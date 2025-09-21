import fs from 'fs';
import Graph, { DirectedGraph } from 'graphology';
import graphml from 'graphology-graphml';

/**
 * Reads a GraphML file and returns a subgraph containing all nodes
 * connected to the given vertexId up to 5 levels up and 5 levels down.
 * Uses graphology-graphml for import and graphology for graph operations.
 *
 * @param {string} filePath - Path to the GraphML file
 * @returns {string} - A DOT format string representing the subgraph
 */
function getSubgraphAroundVertex(filePath, methodName, className, depth) {
    console.log(`Loading graph from ${filePath} for method: ${methodName} in class: ${className}...`);
    // Read and parse the GraphML file
    const graph = loadGraphml(filePath);
    const centerNode = graph.findNode((node, attrs) =>
        node.toLocaleLowerCase().includes(methodName) && node.toLocaleLowerCase().includes(className)
    );

    if (!centerNode) {
        console.error(`Node with method: ${methodName} and class: ${className} not found.`);
        throw new Error(`Node with method: ${methodName} and class: ${className} not found in graph.`);
    }

    // BFS to collect nodes up to 5 levels down (outgoing edges)
    const downNodes = new Set([centerNode]);
    let currentLevel = new Set([centerNode]);
    for (let i = 0; i < 5; i++) {
        const nextLevel = new Set();
        for (const node of currentLevel) {
            graph.outNeighbors(node).forEach(neigh => {
                if (!downNodes.has(neigh)) {
                    downNodes.add(neigh);
                    nextLevel.add(neigh);
                }
            });
        }
        if (nextLevel.size === 0) break;
        currentLevel = nextLevel;
    }

    // BFS to collect nodes up to 5 levels up (incoming edges)
    const upNodes = new Set([centerNode]);
    currentLevel = new Set([centerNode]);
    for (let i = 0; i < 5; i++) {
        const nextLevel = new Set();
        for (const node of currentLevel) {
            graph.inNeighbors(node).forEach(neigh => {
                if (!upNodes.has(neigh)) {
                    upNodes.add(neigh);
                    nextLevel.add(neigh);
                }
            });
        }
        if (nextLevel.size === 0) break;
        currentLevel = nextLevel;
    }

    // Union of upNodes and downNodes
    const subgraphNodes = new Set([...upNodes, ...downNodes]);

    // Create subgraph
    const subgraph = new Graph.DirectedGraph({ allowSelfLoops: true });
    for (const node of subgraphNodes) {
        subgraph.addNode(node, graph.getNodeAttributes(node));
    }
    graph.forEachEdge((edge, attr, source, target) => {
        if (subgraph.hasNode(source) && subgraph.hasNode(target)) {
            subgraph.addEdge(source, target, attr);
        }
    });

    return toDot(subgraph);
}

function loadGraphml(filePath) {
    const graphmlContent = fs.readFileSync(filePath, 'utf-8');
    var graph = graphml.parse(DirectedGraph, graphmlContent);
    console.log(`Loaded graph with ${graph.order} nodes and ${graph.size} edges.`);
    return graph;
}

/**
 * 
 * @param {Graph} graph 
 * @returns DOT format string
 */
function toDot(graph) {
    let lines = [];
    const directed = graph.type === 'directed';
    const edgeOp = directed ? '->' : '--';

    // header
    lines.push(`${directed ? 'digraph' : 'graph'} G {`);

    // nodes
    graph.forEachNode((node, attrs) => {
        const label = attrs.label || node;
        lines.push(`  "${node}" [ label="${label}" ];`);
    });

    // edges
    graph.forEachEdge((edgeKey, attrs, source, target) => {
        // const label = attrs.label ? ` [label="${attrs.label}"]` : '';
        lines.push(`  "${source}" ${edgeOp} "${target}";`);
    });

    lines.push('}');
    return lines.join('\n');
}

export { getSubgraphAroundVertex, loadGraphml };
