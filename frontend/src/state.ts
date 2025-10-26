import { DirectedGraph } from "graphology";

export const callGraph = new DirectedGraph();
export const classGraph = new DirectedGraph();

export const filterState: FilterState = { searchQuery: "", clazzsearchQuery: "", connectionLevel: "1" };
export const traceState: TraceState = {};
export const hoverState: HoverState = {
    nodeInfo: {
        parentName: "com.example.MyClass",
        name: "doSomething",
        annotations: [],
        callers: 0,
        callees: 0
    }
};


export interface HoverState {
    hoveredNode?: string;
    hoveredNeighbors?: Set<string>;
    nodeInfo: {
        parentName: string;
        name: string;
        annotations: string[];
        callers: number;
        callees: number;
    }
}

export interface FilterState {
    searchQuery: string;
    clazzsearchQuery: string;
    selectedNode?: string;
    suggestions?: Set<string>;
    connectionLevel: string;
}

export interface TraceState {
    source?: string;
    target?: string;
    tracedPath?: Set<string> | null;
}