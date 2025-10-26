import type { DirectedGraph } from "graphology";
import type Sigma from "sigma";
import type { NodeDisplayData, EdgeDisplayData } from "sigma/types";
import { filterState, hoverState, traceState } from "./state";

export function setupReducers(renderer: Sigma) {
    // Render nodes accordingly to the internal state:
    // 1. If a node is selected, it is highlighted
    // 2. If there is query, all non-matching nodes are faded
    // 3. If there is a hovered node, all non-neighbor nodes are faded
    const graph = renderer.getGraph() as DirectedGraph;
    renderer.setSetting("nodeReducer", (node, data) => {
        const res: Partial<NodeDisplayData> = { ...data };

        if (hoverState.hoveredNeighbors?.has(node)) {
            res.zIndex = 1;
            res.forceLabel = true;
        }

        if (hoverState.hoveredNeighbors && !hoverState.hoveredNeighbors.has(node) && hoverState.hoveredNode !== node) {
            res.hidden = true;
            res.zIndex = 0;
            res.highlighted = false;
        }

        if (filterState.suggestions && !hoverState.hoveredNode) {
            if (filterState.suggestions.has(node)) {
                res.forceLabel = true;
            } else {
                res.hidden = true;
                res.zIndex = 0;
            }
        }

        if (filterState.selectedNode === node) {
            res.highlighted = true;
        }

        if (traceState.source === node || traceState.target === node) {
            res.highlighted = true;
            res.zIndex = 1;
            res.forceLabel = true;
        }

        if (!hoverState.hoveredNode && traceState.tracedPath && traceState.source !== node && traceState.target !== node) {
            res.hidden = true;
            res.zIndex = 0;
        }

        if (traceState.tracedPath?.has(node)) {
            res.hidden = false;
            res.zIndex = 1;
            res.forceLabel = true;
        }
        return res;
    });


    // Render edges accordingly to the internal state:
    // 1. If a node is hovered, the edge is hidden if it is not connected to the
    //    node
    // 2. If there is a query, the edge is only visible if it connects two
    //    suggestions
    renderer.setSetting("edgeReducer", (edge, data) => {
        const res: Partial<EdgeDisplayData> = { ...data }; // reset hidden status
        if (hoverState.hoveredNode &&
            !graph.extremities(edge).every((n) => n === hoverState.hoveredNode || hoverState.hoveredNeighbors?.has(n))) {
            res.zIndex = 0;
            res.hidden = true;
        }
        else if (filterState.suggestions && !hoverState.hoveredNode &&
            (!filterState.suggestions.has(graph.source(edge)) || !filterState.suggestions.has(graph.target(edge)))) {
            res.zIndex = 0;
            res.hidden = true;
        }
        else {
            res.hidden = false;
            res.zIndex = 2;
        }
        if (traceState.tracedPath &&
            traceState.tracedPath.has(graph.target(edge))) {
            res.size = 3;
            if (!graph.extremities(edge).includes(hoverState.hoveredNode ?? '')) res.color = "#ffdd00ff";
            res.zIndex = 2;
            res.hidden = false;
        }
        return res;
    });
}
