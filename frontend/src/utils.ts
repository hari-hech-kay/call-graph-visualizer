import { animate } from "animejs";
import Color from "color";
import Graph, { DirectedGraph } from "graphology";
import type { Attributes } from "graphology-types";

/*
 * Helpers
 */
export async function getProjectsList() {
    const response = await fetch('http://localhost:3000/projects');
    return response.json() as Promise<string[]>;
}

export function getNeighborsUptoDegree(graph: Graph, node: string, degree: number = 1): Set<string> {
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

export function animateNodeSize(graph: DirectedGraph, node: string, mode: "grow" | "shrink") {
    // console.log('Before. node: ' + node + ' Mode: ' + mode);
    // console.log('Size: ' + graph.getNodeAttribute(node, "size"));
    // console.log('OrigSize: ' + graph.getNodeAttribute(node, "origSize"));

    if (graph.getNodeAttribute(node, "size") > graph.getNodeAttribute(node, "origSize") && mode === "grow") {
        return;
    }
    animate(
        graph.getNodeAttributes(node),
        {
            ease: "outExpo",
            size: mode === "grow" ? graph.getNodeAttribute(node, "size") * 1.2 : graph.getNodeAttribute(node, "origSize"),
            duration: 300,
            onComplete: () => {
                // console.log('After. node: ' + node + ' Mode: ' + mode);
                // console.log('Size: ' + graph.getNodeAttribute(node, "size"));
                // console.log('OrigSize: ' + graph.getNodeAttribute(node, "origSize"));
            },
        }).play();

}

// export function getMethodNameFromFQName(node: string): string {
//   // Assumes node is a fully qualified name like 'com.example.Class.method(java.lang.String)'
//   // Returns just the method name (after the last dot, before the first parenthesis)
//   const parts = node.split("(")[0].split(".");
//   return parts[parts.length - 1];
// }

// export function getClassNameFromFQName(node: string): string {
//   // Assumes node is a fully qualified name like 'com.example.Class.method(java.lang.String)'
//   // Returns just the class name before the first parenthesis & before the last dot)
//   const parts = node.split("(")[0].split(".");
//   return parts[parts.length - 2];
// }

export function stringToColor(str: string, mode: "light" | "dark" = "light"): string {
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



export function getDegreeRange(graph: DirectedGraph<Attributes, Attributes, Attributes>) {
    let min = Infinity, max = -Infinity;
    // let communities = new Map();

    graph.forEachNode((node) => {
        const degree = graph.degree(node);
        // communities.set(graph.getNodeAttribute(node, 'community'), communities.get(graph.getNodeAttribute(node, 'community')) + 1 || 1);
        if (degree < min) min = degree;
        if (degree > max) max = degree;
    });
    console.log(`Min degree: ${min}, Max degree: ${max}`);
    return { min, max };
}
export function computeHash(input: string) {
    return Buffer.from(input, 'base64').toString('hex');
}

