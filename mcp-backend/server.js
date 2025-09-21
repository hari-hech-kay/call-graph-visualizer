import { FastMCP } from 'fastmcp';
import z from 'zod';
import { getSubgraphAroundVertex } from './functions.js';

const server = new FastMCP({
    name: 'Call Hierarchy MCP',
    version: '1.0.0',
    instructions: 'This MCP server provides the call hierarchy for coding AI agents.'
});

// server.addTool({
//     name: 'getQualifiedMethodName',
//     description: 'Returns the fully qualified name of a method given a class and method name.',
//     parameters: z.object({
//         className: z.string(),
//         methodName: z.string(),
//     }),
//     execute: async (args) => {
//         return `${args.className}.${args.methodName}`;
//     },
// });

server.addTool({
    annotations: {
        readOnlyHint: true,
        title: 'Get Method Call Hirarchy',
    },
    name: 'getCallHierarchyGraph',
    description: `Generates the call hierarchy for a given method inside a class, up to 5 levels deep in both directions (incoming and outgoing calls).The result is returned as a Graphviz DOT format string representing the directed graph of methods and their invocation relationships.

    This allows downstream clients (e.g., IDE plugins, AI copilots, visualizers) to render or analyze the call graph. The returned method names are fully qualified names.`,
    parameters: z.object({
        methodName: z.string({ description: 'Simple method name without paranthesis , e.g., "calculateTotal"' }),
        classname: z.string({ description: 'Class name, e.g., "OrderService"' }),
        depth: z.number().min(3).max(10).default(5).optional({ description: 'Depth of the call hierarchy to explore in both directions (default is 5)' }),
    }),
    execute: async (args) => {
        console.log(`Generating call hierarchy for method: ${args.methodName} in class: ${args.classname} with depth: ${args.depth}`);
        const dotfile = getSubgraphAroundVertex('./backend/data/call_graph.graphml', args.methodName.toLocaleLowerCase(), args.classname.toLocaleLowerCase(), args.depth || 5);
        return dotfile;
    },
});

export default server;