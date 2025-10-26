import Sigma from "sigma";
import forceAtlas2 from "graphology-layout-forceatlas2";
import FA2Layout from "graphology-layout-forceatlas2/worker";
import Color from "color";
import { DEFAULT_SETTINGS } from "sigma/settings";
import NodeHaloProgram from "./node.halo";
import { createEdgeCompoundProgram, createNodeCompoundProgram, EdgeArrowHeadProgram, NodeCircleProgram, NodePointProgram } from "sigma/rendering";
import noverlap from "graphology-layout-noverlap";
import { interpolateCividis, interpolateCool, interpolateRainbow, interpolateSinebow, interpolateWarm } from "d3-scale-chromatic";
import { scaleSequential } from "d3-scale";
import { interpolateNumber } from "d3-interpolate";
import * as util from "./utils"
import { setupReducers } from "./reducers";
import { NodeDiamondProgram } from "./node-diamond/node-diamond";
import { filterState, hoverState, callGraph, classGraph } from "./state";
import { renderClazzSearchBox, setTraceNodeAndPath, updateMethodInfoUI } from "./sidebar";
import { drawDiscNodeHoverDark } from "./draw-node-hover";
import { NodeBorderProgram } from "@sigma/node-border";
import { collectLayout, assignLayout } from 'graphology-layout/utils';
import louvain from "graphology-communities-louvain";
import { DottedEdgeClampedProgram } from "./edge-dotted/dotted-edge";
import { EdgeCurvedArrowProgram } from "@sigma/edge-curve";
import type { DirectedGraph } from "graphology";
// import bootbox from "bootbox";
import Swal from 'sweetalert2'
const projects = await util.getProjectsList();
let fa2Layout: FA2Layout;



// Retrieve some useful DOM elements:
const container = document.getElementById("sigma-container") as HTMLElement;
const edgeColor = "#222222ff";
// const edgeColor = "#f7f7f7ff";
let currentProject = "";
let currentGraph: DirectedGraph = callGraph;
export let graphMode: string = 'callGraph';
let classGraphLastModified: Date;

loadProjectsList();

export const renderer = new Sigma(callGraph, container, {
  ...DEFAULT_SETTINGS,
  hideEdgesOnMove: false,
  hideLabelsOnMove: true,
  zoomDuration: 500,
  zIndex: true,
  labelColor: { color: "#d1d1d1ff" },
  labelFont: "Roboto",
  minEdgeThickness: 2.5,
  defaultEdgeColor: edgeColor,
  doubleClickZoomingDuration: 500,
  defaultDrawNodeHover: drawDiscNodeHoverDark,
  nodeProgramClasses: {
    circle: createNodeCompoundProgram([
      NodeHaloProgram,
      NodePointProgram,
      NodeBorderProgram
    ]),
    diamond: createNodeCompoundProgram([
      NodeHaloProgram,
      NodeDiamondProgram,
      // NodeBorderProgram
    ]),
  },
  nodeHoverProgramClasses: {
    circle: createNodeCompoundProgram([
      NodeHaloProgram,
      NodePointProgram,
      NodeBorderProgram
    ]),
    diamond: createNodeCompoundProgram([
      NodeHaloProgram,
      NodeDiamondProgram,
      // NodeBorderProgram
    ]),
  },
  edgeProgramClasses: {
    dotted_arrow: createEdgeCompoundProgram([
      EdgeArrowHeadProgram,
      DottedEdgeClampedProgram
    ]),
    curved_arrow: EdgeCurvedArrowProgram
  }
});

setupReducers(renderer);
hoverFeature();
navigateToCodeFeature();
tracepathFeature();
// dragAndDropFeature();

function hoverFeature() {
  renderer.on("enterNode", ({ node }) => {

    currentGraph.forEachOutEdge(node, (edge, attrs) => {
      currentGraph.mergeEdgeAttributes(edge, { 'color': '#bc0000ff', 'zIndex': 2, 'size': 2 });
    });
    currentGraph.forEachInEdge(node, (edge, attrs) => {
      currentGraph.mergeEdgeAttributes(edge, { 'color': '#00ca0095', 'zIndex': 2, 'size': 2 });
    });
    setHoveredNode(node);
    util.animateNodeSize(currentGraph, node, "grow");
    hoverState.hoveredNeighbors?.forEach(n => util.animateNodeSize(currentGraph, n, "grow"));
  });

  renderer.on("leaveNode", ({ node }) => {
    currentGraph.forEachOutEdge(node, (edge, attrs) => {
      currentGraph.mergeEdgeAttributes(edge, { 'color': edgeColor, 'zIndex': 0, 'size': 1 });
    });
    currentGraph.forEachInEdge(node, (edge, attrs) => {
      currentGraph.mergeEdgeAttributes(edge, { 'color': edgeColor, 'zIndex': 0, 'size': 1 });
    });

    util.animateNodeSize(currentGraph, node, "shrink");
    hoverState.hoveredNeighbors?.forEach(n => util.animateNodeSize(currentGraph, n, "shrink"));
    setHoveredNode(undefined);
  });
}

function tracepathFeature() {
  renderer.on("clickNode", ({ node }) => {
    if (currentGraph === classGraph) return;
    setTraceNodeAndPath(node);
  });
}

function navigateToCodeFeature() {
  renderer.on("doubleClickNode", async ({ node }) => {
    const location: string = currentGraph.getNodeAttribute(node, "location") || '';
    if (!location) {
      console.warn("No location info for node:", node);
      return;
    }
    const userIDE = localStorage.getItem(`user_ide`);
    if (userIDE) {
      callBackendToOpenIDE(location, userIDE);
      return;
    }
    console.warn("No user IDE set for opening in IDE.");

    const { value: ide } = await Swal.fire({
      title: "Select preferred IDE to open code",
      footer: "<p>Selected IDE should be installed and available in system PATH</p>",
      input: "radio",
      inputOptions: {
        'sts': 'STS',
        'vscode': 'VS Code',
        'intellij': 'IntelliJ IDEA',
        'npp': 'Notepad++'
      },
      inputValidator: (value: string) => {
        if (!value)
          return "You need to choose something!";
      }
    });

    if (ide) {
      callBackendToOpenIDE(location, ide);
    }
  });
}





function callBackendToOpenIDE(location: string, userIDE: string) {
  fetch("http://localhost:3000/open-in-ide", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ location, userIDE })
  })
    .then(response => {
      if (!response.ok) {
        throw new Error(`Failed to open in IDE: ${response.status} ${response.statusText}`);
      }
      localStorage.setItem(`user_ide`, userIDE);
      return response.json();
    })
    .then(data => {
      console.log("IDE open response:", data);
    })
    .catch(err => {
      console.error("Error opening in IDE:", err);
    });
}

function dragAndDropFeature() {
  // State for drag'n'drop
  let draggedNode: string | null = null;
  let isDragging = false;

  // On mouse down on a node
  //  - we enable the drag mode
  //  - save in the dragged node in the state
  //  - highlight the node
  //  - disable the camera so its state is not updated
  renderer.on("downNode", (e) => {
    isDragging = true;
    draggedNode = e.node;
    currentGraph.setNodeAttribute(draggedNode, "highlighted", true);
    if (!renderer.getCustomBBox()) renderer.setCustomBBox(renderer.getBBox());
  });

  // On mouse move, if the drag mode is enabled, we change the position of the draggedNode
  renderer.on("moveBody", ({ event }) => {
    if (!isDragging || !draggedNode) return;

    // Get new position of node
    const pos = renderer.viewportToGraph(event);

    currentGraph.setNodeAttribute(draggedNode, "x", pos.x);
    currentGraph.setNodeAttribute(draggedNode, "y", pos.y);

    // Prevent sigma to move camera:
    event.preventSigmaDefault();
    event.original.preventDefault();
    event.original.stopPropagation();
  });

  // On mouse up, we reset the dragging mode
  const handleUp = () => {
    if (draggedNode) {
      currentGraph.removeNodeAttribute(draggedNode, "highlighted");
    }
    isDragging = false;
    draggedNode = null;
  };
  renderer.on("upNode", handleUp);
  renderer.on("upStage", handleUp);
}

function setHoveredNode(node?: string) {
  if (node) {
    hoverState.hoveredNode = node;
    hoverState.hoveredNeighbors = new Set(util.getNeighborsUptoDegree(currentGraph, node, Number.parseInt(filterState.connectionLevel)));
    let parentName: string = currentGraph.getNodeAttribute(node, "clazz") || "";
    // Reduce first 4 package names to their first letter, like logging
    parentName = simplifyFQName(parentName);
    hoverState.nodeInfo = {
      parentName: parentName,
      name: "",
      annotations: (currentGraph.getNodeAttribute(node, "annotations") as string ?? "").split(",").filter(s => s.length > 0).map(s => '@'.concat(s.trim())),
      callees: currentGraph.outDegree(node),
      callers: currentGraph.inDegree(node)
    }

    hoverState.nodeInfo.annotations.sort();
    if (currentGraph === callGraph)
      hoverState.nodeInfo.name = currentGraph.getNodeAttribute(node, "returns") + " "
        + currentGraph.getNodeAttribute(node, "label")
          .concat('(')
          .concat((currentGraph.getNodeAttribute(node, "parameters") || "").replaceAll(',', ', ') ?? "")
          .concat(')');
    else
      hoverState.nodeInfo.name = currentGraph.getNodeAttribute(node, "tag").concat(' ').concat(simplifyFQName(node));
    updateMethodInfoUI();
  }

  if (!node) {
    hoverState.hoveredNode = undefined;
    hoverState.hoveredNeighbors = undefined;
    hoverState.nodeInfo = {
      parentName: "",
      name: "",
      annotations: [],
      callees: 0,
      callers: 0
    }
    updateMethodInfoUI(true);
  }

  // Refresh rendering
  renderer.refresh({
    // We don't touch the graph data so we can skip its reindexation
    // skipIndexation: true,
  });
}

function simplifyFQName(parentName: string) {
  if (parentName) {
    const parts = parentName.split(".");
    if (parts.length >= 6) {
      // First 4 as initials, rest as is
      parentName =
        parts.slice(0, 5).map(p => p[0]).join(".") +
        "." +
        parts.slice(5).join(".");
    } else if (parts.length > 1) {
      // Less than 5 parts, reduce all but last to initials
      parentName =
        parts.slice(0, parts.length - 1).map(p => p[0]).join(".") +
        "." +
        parts[parts.length - 1];
    }
    // If only one part, leave as is
  }
  parentName = parentName.replaceAll('.', '.\u200B');
  return parentName;
}

function switchGraph(mode: 'callGraph' | 'classGraph') {
  if (fa2Layout && fa2Layout.isRunning()) {
    fa2Layout.stop();
  }
  currentGraph = currentGraph === callGraph ? classGraph : callGraph;
  renderer.setGraph(currentGraph);
  runLayout(mode, classGraphLastModified);
  setupReducers(renderer);
  renderer.refresh();
}

async function fetchProjectData(project: string): Promise<any> {
  const res = await fetch(`http://localhost:3000/${project}`);
  if (!res.ok) throw new Error(`Failed to fetch ${project}: ${res.status} ${res.statusText}`);
  return res.json();
}

async function onProjectSelected(project: string) {
  currentProject = project;
  if (fa2Layout && fa2Layout.isRunning()) {
    fa2Layout.stop();
  }
  // Replace this with your actual logic
  console.log("Project selected:", project);

  try {
    const data = await fetchProjectData(project);

    callGraph.clear();
    callGraph.import(data.callGraph);
    classGraph.clear();
    classGraph.import(data.classGraph);

    currentGraph = callGraph;
    preprocessCallGraph(new Date(data.callGraphLastModified));
    preprocessClassGraph(new Date(data.classGraphLastModified));
    classGraphLastModified = new Date(data.classGraphLastModified);

    // Setting forcelayout2 settings and layout
    runLayout("callGraph", new Date(data.callGraphLastModified));

    const exported = currentGraph.export();
    console.log("Graph data:", exported);
    switchContainer?.classList.remove('hide');

  } catch (err) {
    console.error("Failed to load project:", err);
  }
}

function preprocessCallGraph(lastModified: Date) {
  const communityCount = runCommunityDetection(callGraph);
  const degreeRange = util.getDegreeRange(callGraph);
  const colorInterpolator = scaleSequential(interpolateRainbow).domain([0, communityCount]);
  const sizeInterpolator = interpolateNumber(4, 16);

  callGraph.forEachNode((_, attrs) => {
    // attrs.parameters = "water,batter,classLevelOption,multileSupport,purpose,clientId,headername,waterLevel";
    attrs.color = colorInterpolator(attrs["community"]);
    attrs.size = sizeInterpolator(attrs["Eigenvector Centrality"]);
    attrs.origSize = sizeInterpolator(attrs["Eigenvector Centrality"]);
    attrs.borderColor = Color(attrs.color).hexa();
    attrs.haloColor = Color(attrs.color).hexa();
    attrs.haloSize = attrs.size * 8;
    attrs.haloIntensity = 0.04;
    if (attrs.tag === 'abstract') {
      attrs.type = "diamond";
    }
  });
  callGraph.forEachEdge((_, attrs) => {
    attrs.type = attrs.weight === 1.5 ? "curved_arrow" : "arrow";
  });
}

function preprocessClassGraph(lastModified: Date) {
  const communityCount = runCommunityDetection(classGraph);
  const degreeRange = util.getDegreeRange(classGraph
  );
  const colorInterpolator = scaleSequential(interpolateRainbow).domain([0, communityCount]);
  const sizeInterpolator = interpolateNumber(4, 16);

  classGraph.forEachNode((_, attrs) => {
    attrs.color = colorInterpolator(attrs["community"]);
    attrs.size = sizeInterpolator(attrs["Eigenvector Centrality"]);
    attrs.origSize = sizeInterpolator(attrs["Eigenvector Centrality"]);
    attrs.borderColor = Color(attrs.color).hexa();
    attrs.haloColor = Color(attrs.color).hexa();
    attrs.haloSize = attrs.size * 8;
    attrs.haloIntensity = 0.04;
    if (attrs.tag === "abstract") {
      attrs.color = "#0000000c"
    }
    if (attrs.tag === "interface") {
      attrs.type = "diamond";
    }
  });

  classGraph.forEachEdge((_, attrs) => {
    attrs.type = "arrow";
  });
}

function runCommunityDetection(graph: DirectedGraph) {
  const graphCopy = graph.copy();
  graphCopy.forEachNode((node, _) => {
    if (graph.degree(node) === 0)
      graphCopy.dropNode(node);
  });

  const louvainOutput = louvain.detailed(graphCopy, { resolution: 1 });
  Object.entries(louvainOutput.communities).forEach(([node, community]) => {
    graph.setNodeAttribute(node, "community", community);
  });

  graph.updateEachNodeAttributes((_, attrs) => {
    if (typeof attrs.community !== 'number') {
      attrs.community = louvainOutput.count; // Assign to a separate community for isolated nodes
    }
    return attrs;
  });

  const communityCount = louvainOutput.count;
  console.table(louvainOutput.communities);
  console.log(`Detected ${communityCount} communities.`);
  return communityCount;
}

function runLayout(mode: string, lastModified: Date) {
  if (fa2Layout && fa2Layout.isRunning()) {
    fa2Layout.stop();
  }

  const storedLayout = localStorage.getItem(`layout_${mode}_${currentProject}`);
  const storedLastModified = localStorage.getItem(`graph_modified_${mode}_${currentProject}`);

  if (storedLayout && storedLastModified && lastModified.getTime() <= new Date(storedLastModified).getTime()) {
    assignLayout(currentGraph, JSON.parse(storedLayout));
    renderer.refresh();
    console.log("Restored layout from localStorage");
    return;
  }

  console.log("Running layout...")
  const sensibleSettings = forceAtlas2.inferSettings(currentGraph);
  console.log("Inferred settings:", sensibleSettings);
  sensibleSettings.scalingRatio = 700;
  sensibleSettings.gravity = 0.005;
  sensibleSettings.linLogMode = true;
  sensibleSettings.strongGravityMode = true;
  fa2Layout = new FA2Layout(currentGraph, {
    settings: sensibleSettings,
  });
  fa2Layout.start();
  setTimeout(() => {
    fa2Layout.stop();
    noverlap.assign(currentGraph, 1000);
    renderer.refresh();
    const layoutData = collectLayout(currentGraph);
    localStorage.setItem(`graph_modified_${mode}_${currentProject}`, lastModified.toISOString());
    console.log("New graph modified time saved to localStorage");
    localStorage.setItem(`layout_${mode}_${currentProject}`, JSON.stringify(layoutData));
    console.log("Layout finished and saved to localStorage");
  }, 60000);
}

function loadProjectsList() {
  const projectList = document.getElementById("graph-list") as HTMLUListElement;
  if (projectList && Array.isArray(projects)) {
    projectList.innerHTML = "";
    projects.forEach((project: string) => {
      const li = document.createElement("li");
      li.textContent = project;
      li.dataset.graph = project;
      li.addEventListener("click", () => {
        const pElem = container.getElementsByTagName("p").item(0);
        if (pElem) pElem.innerText = ""; // Clear previous graph
        onProjectSelected(project);
      });
      projectList.appendChild(li);
    });
  }
}

// Wire up the Methods <-> Classes toggle
const switchMethodsBtn = document.getElementById('switch-methods') as HTMLButtonElement | null;
const switchClassesBtn = document.getElementById('switch-classes') as HTMLButtonElement | null;
function setToggleActive(mode: 'callGraph' | 'classGraph') {
  if (switchMethodsBtn && switchClassesBtn) {
    if (mode === 'callGraph') {
      switchMethodsBtn.classList.add('active');
      switchMethodsBtn.setAttribute('aria-pressed', 'true');
      switchClassesBtn.classList.remove('active');
      switchClassesBtn.setAttribute('aria-pressed', 'false');
    } else {
      switchClassesBtn.classList.add('active');
      switchClassesBtn.setAttribute('aria-pressed', 'true');
      switchMethodsBtn.classList.remove('active');
      switchMethodsBtn.setAttribute('aria-pressed', 'false');
    }
  }
  // update container class for sliding knob
  updateContainerModeClass(mode);
}

// Keep the visual sliding knob in sync by toggling a mode class on the container
const switchContainer = document.getElementById('switch-graph') as HTMLElement | null;
const updateContainerModeClass = (mode: 'callGraph' | 'classGraph') => {
  if (!switchContainer) return;
  if (mode === 'classGraph') {
    switchContainer.classList.add('mode-classes');
    switchContainer.classList.remove('mode-methods');
  } else {
    switchContainer.classList.add('mode-methods');
    switchContainer.classList.remove('mode-classes');
  }
};

function setGraphMode(mode: 'callGraph' | 'classGraph') {
  graphMode = mode;
  try {
    // switchGraph() toggles between callGraph and classGraph
    // call it only if currentGraph does not already match requested mode
    if (mode === 'callGraph' && currentGraph !== callGraph) {
      switchGraph(mode);
    } else if (mode === 'classGraph' && currentGraph !== classGraph) {
      switchGraph(mode);
    }
    setToggleActive(mode);
    renderClazzSearchBox(mode);
  } catch (err) {
    console.error('Failed to set graph mode:', err);
  }
}

if (switchMethodsBtn) {
  switchMethodsBtn.addEventListener('click', () => setGraphMode('callGraph'));
}
if (switchClassesBtn) {
  switchClassesBtn.addEventListener('click', () => setGraphMode('classGraph'));
}

// initialize toggle to current graph
setToggleActive(currentGraph === callGraph ? 'callGraph' : 'classGraph');
