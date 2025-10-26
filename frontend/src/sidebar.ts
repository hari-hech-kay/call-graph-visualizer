import type { Coordinates } from "sigma/types";
import { filterState, callGraph, traceState } from "./state";
import { hoverState } from "./state";
import type Sigma from "sigma";
import { graphMode, renderer } from "./main";
import { allSimplePaths } from "graphology-simple-path";
import type { DirectedGraph } from "graphology";


// Filter UI logic
const searchInput = document.getElementById("search-input") as HTMLInputElement;
searchInput.addEventListener("input", () => {
    setSearchQuery(searchInput.value || "", renderer);
});

const searchInputClazz = document.getElementById("search-input-clazz") as HTMLInputElement;
const clazzSearchSuggestions = document.getElementById("clazz-suggestions") as HTMLDataListElement;
// Bind search input interactions:
searchInputClazz.addEventListener("input", () => {
    setClazzSearchQuery(searchInputClazz.value || "", renderer);
});
clazzSearchSuggestions.innerHTML = callGraph
    .nodes()
    .map((node) => `<option value="${callGraph.getNodeAttribute(node, "clazz")}"></option>`)
    .join("\n");

export function renderClazzSearchBox(mode: 'callGraph' | 'classGraph') {
    if (mode === 'classGraph') {
        searchInputClazz.classList.add("hide");
        searchInput.placeholder = "Search class...";
    } else {
        searchInputClazz.classList.remove("hide");
        searchInput.placeholder = "Search method...";

    }
}
// --- Callers/Callees UI logic ---
const methodInfoElem = document.getElementById("method-info") as HTMLElement;
const methodClassElem = document.getElementById("method-class") as HTMLElement;
const methodNameElem = document.getElementById("method-name") as HTMLElement;
const annotationListElem = document.getElementById("annotation-list") as HTMLElement;
const tabCallers = document.getElementById("tab-callers") as HTMLButtonElement;
const tabCallees = document.getElementById("tab-callees") as HTMLButtonElement;

// let activeTab: "callers" | "callees" = "callers";

// tabCallers.addEventListener("click", () => {
//   tabCallers.classList.add("active");
//   tabCallees.classList.remove("active");
//   activeTab = "callers";
//   renderMethodList();
// });
// tabCallees.addEventListener("click", () => {
//   tabCallees.classList.add("active");
//   tabCallers.classList.remove("active");
//   activeTab = "callees";
//   renderMethodList();
// });


// Toggle group logic
const toggleGroup = document.querySelectorAll<HTMLButtonElement>(".toggle-group button");

toggleGroup.forEach((btn) => {
    btn.addEventListener("click", () => {
        // remove active class from all
        toggleGroup.forEach((b) => b.classList.remove("active"));
        // set clicked one
        btn.classList.add("active");
        filterState.connectionLevel = btn.dataset.level || "1";

        console.log("Selected degree:", filterState.connectionLevel);
    });
});


//Trace UI logic
const resetGraphButton = document.getElementById("reset-graph-button") as HTMLButtonElement;
const traceContent = document.getElementById("trace-content") as HTMLElement;
const traceContentPara = traceContent?.getElementsByTagName("p").item(0) as HTMLElement;

resetGraphButton?.addEventListener("click", () => {
    traceState.source = undefined;
    traceState.target = undefined;
    traceState.tracedPath = null;
    resetGraphButton.classList.add("hide");
    traceContentPara.classList.remove("green-block");
    traceContentPara.innerText = `Select a source node and target node to trace the path between them`
    renderer.refresh();
});

// Actions:
function setSearchQuery(query: string, renderer: Sigma) {
    const graph = renderer.getGraph() as DirectedGraph;
    filterState.searchQuery = query;

    if (searchInput.value !== query) searchInput.value = query;

    if (query) {
        const lcQuery = query.toLowerCase();
        const suggestions = graph
            .nodes()
            .map((n) => ({ id: n, label: graph.getNodeAttribute(n, "label") as string }))
            .filter(({ label }) => label.toLowerCase().includes(lcQuery));

        // If we have a single perfect match, them we remove the suggestions, and
        // we consider the user has selected a node through the datalist
        // autocomplete:
        if (suggestions.length === 1 && suggestions[0].label === query) {
            filterState.selectedNode = suggestions[0].id;
            filterState.suggestions = undefined;

            // Move the camera to center it on the selected node:
            const nodePosition = renderer.getNodeDisplayData(filterState.selectedNode) as Coordinates;
            renderer.getCamera().animate(nodePosition, {
                duration: 500,
            });
        }
        // Else, we display the suggestions list:
        else {
            filterState.selectedNode = undefined;
            filterState.suggestions = new Set(suggestions.map(({ id }) => id));
        }
    }
    // If the query is empty, then we reset the selectedNode / suggestions state:
    else {
        filterState.selectedNode = undefined;
        filterState.suggestions = undefined;
    }

    // Refresh rendering
    // You can directly call `renderer.refresh()`, but if you need performances
    // you can provide some options to the refresh method.
    // In this case, we don't touch the graph data so we can skip its reindexation
    renderer.refresh({
        skipIndexation: true,
    });
}

function setClazzSearchQuery(query: string, renderer: Sigma) {
    const graph = renderer.getGraph() as DirectedGraph;
    filterState.clazzsearchQuery = query;

    if (searchInputClazz.value !== query) searchInputClazz.value = query;

    if (query) {
        const lcQuery = query.toLowerCase();
        const suggestions = graph
            .nodes()
            .map((n) => ({ id: n, clazz: graph.getNodeAttribute(n, "clazz") as string }))
            .filter(({ clazz }) => clazz.toLowerCase().includes(lcQuery));

        filterState.selectedNode = undefined;
        filterState.suggestions = new Set(suggestions.map(({ id }) => id));

    }
    // If the query is empty, then we reset the selectedNode / suggestions state:
    else {
        filterState.selectedNode = undefined;
        filterState.suggestions = undefined;
    }

    // Refresh rendering
    // You can directly call `renderer.refresh()`, but if you need performances
    // you can provide some options to the refresh method.
    // In this case, we don't touch the graph data so we can skip its reindexation
    renderer.refresh({
        skipIndexation: true,
    });
}

export function updateMethodInfoUI(reset: boolean = false) {
    if (reset) {
        traceContent.classList.remove("hide");
        methodInfoElem.classList.remove("show");
    } else {
        if (!traceState.source && !traceState.target) {
            traceContent.classList.add("hide");
        }
        methodInfoElem.classList.add("show");
    }
    methodClassElem.textContent = hoverState.nodeInfo.parentName;
    methodNameElem.textContent = hoverState.nodeInfo.name;
    tabCallers.textContent = `Callers (${hoverState.nodeInfo.callers})`;
    tabCallees.textContent = `Callees (${hoverState.nodeInfo.callees})`;
    renderAnnotationList();
}

export function setTraceNodeAndPath(node: string) {
    if (!traceState.source) {
        traceState.source = node;
        traceContentPara.classList.add("green-block");
        traceContentPara.innerText = "Source node selected. Now select the target node to trace the path";
    }
    else if (traceState.source && !traceState.target) {
        traceState.target = node;
        // Compute shortest path
        const path = allSimplePaths(callGraph, traceState.source, traceState.target);
        console.log("Traced path:", path);
        if (!path || path.length === 0) {
            traceContentPara.classList.remove("green-block");
            traceContentPara.classList.add("red-block");
            traceContentPara.innerText = "No path found between the selected nodes";
            setTimeout(() => {
                traceContentPara.classList.remove("red-block");
                traceContentPara.innerText = "Select a source node and target node to trace the path between them";
                traceState.source = undefined;
                traceState.target = undefined;
                traceState.tracedPath = null;
            }, 5000);

        }
        else {
            traceState.tracedPath = new Set(path.flat());
            resetGraphButton.classList.remove("hide");
            traceContentPara.innerText = `Path found with ${path.length} possible routes.`
        }
    }
    else if (traceState.source && traceState.target) {
        traceState.source = node;
        traceState.target = undefined;
        traceState.tracedPath = null;
        // showToast("Source node selected. Now select the target node to trace the path");
    }
}

function renderAnnotationList() {
    annotationListElem.innerHTML = hoverState.nodeInfo.annotations.map(item => `<div class="annotation-list-item">${item}</div>`).join("");
}

