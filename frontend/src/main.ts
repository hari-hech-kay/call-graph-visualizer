/**
 * This example showcases sigma's reducers, which aim to facilitate dynamically
 * changing the appearance of nodes and edges, without actually changing the
 * main graphology data.
 */
import Graph, { DirectedGraph } from "graphology";
import Sigma from "sigma";
import forceAtlas2 from "graphology-layout-forceatlas2";
import FA2Layout from "graphology-layout-forceatlas2/worker";
import type { Coordinates, EdgeDisplayData, NodeDisplayData } from "sigma/types";
import Color from "color";
import { DEFAULT_SETTINGS } from "sigma/settings";
import { NodeBorderProgram } from "@sigma/node-border";
import { animate } from "animejs";


const projects = await getProjectsList();
const graph = new DirectedGraph();
let fa2Layout: FA2Layout;
// Type and declare internal state:
const state: State = { searchQuery: "", clazzsearchQuery: "" };

// Retrieve some useful DOM elements:
const container = document.getElementById("sigma-container") as HTMLElement;

// const searchInput = document.getElementById("search-input") as HTMLInputElement;
// const searchSuggestions = document.getElementById("suggestions") as HTMLDataListElement;
// Bind search input interactions:
// searchInput.addEventListener("input", () => {
//   setSearchQuery(searchInput.value || "");
// });
// searchInput.addEventListener("blur", () => {
//   setSearchQuery("");
// });

const searchInputClazz = document.getElementById("search-input-clazz") as HTMLInputElement;
const clazzSearchSuggestions = document.getElementById("clazz-suggestions") as HTMLDataListElement;
// Bind search input interactions:
searchInputClazz.addEventListener("input", () => {
  setClazzSearchQuery(searchInputClazz.value || "");
});
searchInputClazz.addEventListener("blur", () => {
  setClazzSearchQuery("");
});


// Toggle group logic
const toggleGroup = document.querySelectorAll<HTMLButtonElement>(".toggle-group button");
let activeLevel = "1"; // default

toggleGroup.forEach((btn) => {
  btn.addEventListener("click", () => {
    // remove active class from all
    toggleGroup.forEach((b) => b.classList.remove("active"));
    // set clicked one
    btn.classList.add("active");
    activeLevel = btn.dataset.level || "1";

    // 👉 here you can trigger your sigma logic
    console.log("Selected degree:", activeLevel);
    // e.g. highlightNeighbors(node, parseInt(activeLevel));
  });
});

loadProjectsList();




const renderer = new Sigma(graph, container, {
  ...DEFAULT_SETTINGS,
  hideEdgesOnMove: false,
  hideLabelsOnMove: true,
  zoomDuration: 500,
  labelColor: { color: "#0000009b" },
  labelFont: "Roboto",
  minEdgeThickness: 2.5,
  defaultEdgeColor: "#0000005f",
  doubleClickZoomingDuration: 500,
  nodeProgramClasses: { circle: NodeBorderProgram },
});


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

// Actions:
// function setSearchQuery(query: string) {
//   state.searchQuery = query;

//   if (searchInput.value !== query) searchInput.value = query;

//   if (query) {
//     const lcQuery = query.toLowerCase();
//     const suggestions = graph
//       .nodes()
//       .map((n) => ({ id: n, label: graph.getNodeAttribute(n, "label") as string, clazz: graph.getNodeAttribute(n, "clazz") as string }))
//       .filter(({ label, clazz }) => label.toLowerCase().includes(lcQuery) || clazz.toLowerCase().includes(lcQuery));

//     // If we have a single perfect match, them we remove the suggestions, and
//     // we consider the user has selected a node through the datalist
//     // autocomplete:
//     if (suggestions.length === 1 && suggestions[0].label === query) {
//       state.selectedNode = suggestions[0].id;
//       state.suggestions = undefined;

//       // Move the camera to center it on the selected node:
//       const nodePosition = renderer.getNodeDisplayData(state.selectedNode) as Coordinates;
//       renderer.getCamera().animate(nodePosition, {
//         duration: 500,
//       });
//     }
//     // Else, we display the suggestions list:
//     else {
//       state.selectedNode = undefined;
//       state.suggestions = new Set(suggestions.map(({ id }) => id));
//     }
//   }
//   // If the query is empty, then we reset the selectedNode / suggestions state:
//   else {
//     state.selectedNode = undefined;
//     state.suggestions = undefined;
//   }

//   // Refresh rendering
//   // You can directly call `renderer.refresh()`, but if you need performances
//   // you can provide some options to the refresh method.
//   // In this case, we don't touch the graph data so we can skip its reindexation
//   renderer.refresh({
//     skipIndexation: true,
//   });
// }

function setClazzSearchQuery(query: string) {
  state.clazzsearchQuery = query;

  if (searchInputClazz.value !== query) searchInputClazz.value = query;

  if (query) {
    const lcQuery = query.toLowerCase();
    const suggestions = graph
      .nodes()
      .map((n) => ({ id: n, clazz: graph.getNodeAttribute(n, "clazz") as string }))
      .filter(({ clazz }) => clazz.toLowerCase().includes(lcQuery));

    // If we have a single perfect match, them we remove the suggestions, and
    // we consider the user has selected a node through the datalist
    // autocomplete:

    state.selectedNode = undefined;
    state.suggestions = new Set(suggestions.map(({ id }) => id));

  }
  // If the query is empty, then we reset the selectedNode / suggestions state:
  else {
    state.selectedNode = undefined;
    state.suggestions = undefined;
  }

  // Refresh rendering
  // You can directly call `renderer.refresh()`, but if you need performances
  // you can provide some options to the refresh method.
  // In this case, we don't touch the graph data so we can skip its reindexation
  renderer.refresh({
    skipIndexation: true,
  });
}

function setHoveredNode(node?: string) {
  if (node) {
    state.hoveredNode = node;
    state.hoveredNeighbors = new Set(getNeighborsUptoDegree(graph, node, Number.parseInt(activeLevel)));
  }

  if (!node) {
    state.hoveredNode = undefined;
    state.hoveredNeighbors = undefined;
  }

  // Refresh rendering
  renderer.refresh({
    // We don't touch the graph data so we can skip its reindexation
    skipIndexation: true,
  });
}


// Bind graph interactions:
hoverFeature();
// dragAndDropFeature();

// Render nodes accordingly to the internal state:
// 1. If a node is selected, it is highlighted
// 2. If there is query, all non-matching nodes are faded
// 3. If there is a hovered node, all non-neighbor nodes are faded
renderer.setSetting("nodeReducer", (node, data) => {
  const res: Partial<NodeDisplayData> = { ...data };

  if (state.hoveredNeighbors && !state.hoveredNeighbors.has(node) && state.hoveredNode !== node) {
    res.label = "";
    res.highlighted = false;
    res.color = Color(res.color).fade(0.7).hexa();
  }

  if (state.hoveredNeighbors?.has(node)) {
    res.forceLabel = true;
  }


  if (state.selectedNode === node) {
    res.highlighted = true;
  } else if (state.suggestions) {
    if (state.suggestions.has(node) && !state.hoveredNode) {
      res.forceLabel = true;
      res.highlighted = true;
    } else if (!state.hoveredNode) {
      res.label = "";
      res.color = Color(res.color).fade(0.7).hexa();

    }
  }

  return res;
});

// Render edges accordingly to the internal state:
// 1. If a node is hovered, the edge is hidden if it is not connected to the
//    node
// 2. If there is a query, the edge is only visible if it connects two
//    suggestions
renderer.setSetting("edgeReducer", (edge, data) => {
  const res: Partial<EdgeDisplayData> = { ...data };
  res.hidden = false; // reset hidden status
  if (
    state.hoveredNode &&
    !graph.extremities(edge).every((n) => n === state.hoveredNode || state.hoveredNeighbors?.has(n))
  ) {
    res.hidden = true;
  }
  else if (
    state.suggestions && !state.hoveredNode &&
    (!state.suggestions.has(graph.source(edge)) || !state.suggestions.has(graph.target(edge)))
  ) {
    res.hidden = true;
  }




  return res;
});


function hoverFeature() {
  renderer.on("enterNode", ({ node }) => {

    setHoveredNode(node);
    animateNodeSize(node, "grow");
    state.hoveredNeighbors?.forEach(n => animateNodeSize(n, "grow"));
  });

  renderer.on("leaveNode", ({ node }) => {
    animateNodeSize(node, "shrink");
    state.hoveredNeighbors?.forEach(n => animateNodeSize(n, "shrink"));
    setHoveredNode(undefined);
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
    graph.setNodeAttribute(draggedNode, "highlighted", true);
    if (!renderer.getCustomBBox()) renderer.setCustomBBox(renderer.getBBox());
  });

  // On mouse move, if the drag mode is enabled, we change the position of the draggedNode
  renderer.on("moveBody", ({ event }) => {
    if (!isDragging || !draggedNode) return;

    // Get new position of node
    const pos = renderer.viewportToGraph(event);

    graph.setNodeAttribute(draggedNode, "x", pos.x);
    graph.setNodeAttribute(draggedNode, "y", pos.y);

    // Prevent sigma to move camera:
    event.preventSigmaDefault();
    event.original.preventDefault();
    event.original.stopPropagation();
  });

  // On mouse up, we reset the dragging mode
  const handleUp = () => {
    if (draggedNode) {
      graph.removeNodeAttribute(draggedNode, "highlighted");
    }
    isDragging = false;
    draggedNode = null;
  };
  renderer.on("upNode", handleUp);
  renderer.on("upStage", handleUp);
}

function onProjectSelected(project: string) {
  if (fa2Layout && fa2Layout.isRunning()) {
    fa2Layout.stop();
  }
  // Replace this with your actual logic
  console.log("Project selected:", project);
  fetch(`http://localhost:3000/${project}`)
    .then(r =>
      r.json())
    .then(data => {
      if (data.nodes) {
        for (const nodeId in data.nodes) {
          const node = data.nodes[nodeId];
          node.attributes = {};
          node.attributes.x = Math.random();
          node.attributes.y = Math.random();
        }
      }
      graph.clear();
      graph.import(data);
      graph.forEachNode((node, attrs) => {
        if (typeof attrs.x !== 'number' || typeof attrs.y !== 'number') {
          graph.setNodeAttribute(node, 'x', Math.random());
          graph.setNodeAttribute(node, 'y', Math.random());
        }
        graph.setNodeAttribute(node, 'label', getMethodNameFromFQName(node));
        graph.setNodeAttribute(node, 'clazz', getClassNameFromFQName(node));
        graph.setNodeAttribute(node, 'color', stringToColor(attrs.clazz));
        graph.setNodeAttribute(node, 'size', 6 + graph.degree(node));
        graph.setNodeAttribute(node, 'origSize', 6 + graph.degree(node));
        graph.setNodeAttribute(node, 'borderColor', '#ffffff83');
      });

      const exported = graph.export();
      console.log("Graph data:", exported);

      clazzSearchSuggestions.innerHTML = graph
        .nodes()
        .map((node) => `<option value="${graph.getNodeAttribute(node, "clazz")}"></option>`)
        .join("\n");

      //Setting forcelayout2 settings and layout
      const sensibleSettings = forceAtlas2.inferSettings(graph);
      console.log("Inferred settings:", sensibleSettings);
      // sensibleSettings.adjustSizes = true;
      sensibleSettings.linLogMode = true;
      fa2Layout = new FA2Layout(graph, {
        settings: sensibleSettings,
      });
      fa2Layout.start();
      // renderer.refresh();
      // Stop the layout after 10 seconds
      setTimeout(() => {
        fa2Layout.stop();
      }, 60000);

    });
}



/*
 * Helpers
 */
async function getProjectsList() {
  const response = await fetch('http://localhost:3000/projects');
  return response.json() as Promise<string[]>;
}

function getNeighborsUptoDegree(graph: Graph, node: string, degree: number = 1): Set<string> {
  const visited = new Set<string>();
  function recurse(currentNode: string, currentDegree: number) {
    if (currentDegree === 0) return;
    graph.neighbors(currentNode).forEach((neighbor) => {
      if (!visited.has(neighbor) && neighbor !== node) {
        visited.add(neighbor);
        recurse(neighbor, currentDegree - 1);
      }
    });
  }
  recurse(node, degree);
  return visited;
}

function animateNodeSize(node: string, mode: "grow" | "shrink") {
  if (graph.getNodeAttribute(node, "size") > graph.getNodeAttribute(node, "origSize") && mode === "grow") {
    return;
  }
  animate(
    graph.getNodeAttributes(node),
    {
      size: mode === "grow" ? graph.getNodeAttribute(node, "size") * 1.2 : graph.getNodeAttribute(node, "origSize"),
      duration: 300,
      easing: "easeOutQuad",
      update: () => {
        graph.setNodeAttribute(node, "size", graph.getNodeAttribute(node, "size"));
      },
    });
}

function getMethodNameFromFQName(node: string): string {
  // Assumes node is a fully qualified name like 'com.example.Class.method(java.lang.String)'
  // Returns just the method name (after the last dot, before the first parenthesis)
  const parts = node.split("(")[0].split(".");
  return parts[parts.length - 1];
}

function getClassNameFromFQName(node: string): string {
  // Assumes node is a fully qualified name like 'com.example.Class.method(java.lang.String)'
  // Returns just the class name before the first parenthesis & before the last dot)
  const parts = node.split("(")[0].split(".");
  return parts[parts.length - 2];
}

function stringToColor(str: string, mode: "light" | "dark" = "light"): string {
  // Hash string to number
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }

  // Map hash → hue (0–360)
  const hue = Math.abs(hash) % 360;

  // Set saturation and lightness based on mode
  const saturation = 60;
  const lightness = mode === "light" ? 40 : 70;

  return Color.hsl(hue, saturation, lightness).hex();
}

interface State {
  clazzsearchQuery: string;
  hoveredNode?: string;
  searchQuery: string;

  // State derived from query:
  selectedNode?: string;
  suggestions?: Set<string>;

  // State derived from hovered node:
  hoveredNeighbors?: Set<string>;
}

