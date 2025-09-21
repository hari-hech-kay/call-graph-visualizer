
import express from "express";
import { loadGraphml } from './functions.js';
import cors from 'cors';

const app = express();
app.use(cors());
const graph = loadGraphml('./backend/data/call_graph.graphml');

// // Serve static files (for sigma.js, css, etc.)
// app.use(express.static('public'));

// Endpoint to get graph data as JSON
app.get('/graph', (req, res) => {
	// Export graphology graph to a format Sigma.js can use
	// We'll use the "graphology" format directly
	res.json(graph.export());
});

// Serve the visualization HTML
// app.get('/', (req, res) => {
//     res.send(`
// 		<!DOCTYPE html>
// 		<html lang="en">
// 		<head>
// 			<meta charset="UTF-8">
// 			<title>Graph Visualization</title>
// 			<style>
// 				html, body, #container { height: 100%; margin: 0; padding: 0; }
// 				#container { width: 100vw; height: 100vh; }
// 				#controls { position: absolute; top: 10px; left: 10px; background: #fff; padding: 10px; border-radius: 8px; z-index: 10; }
// 			</style>
// 			<script src="https://unpkg.com/graphology@0.25.0/dist/graphology.umd.min.js"></script>
// 			<script src="https://unpkg.com/sigma@3.0.0/dist/sigma.min.js"></script>
// 		</head>
// 		<body>
// 			<div id="controls">
// 				<label>Filter by label: <input id="filter" type="text" /></label>
// 				<button id="reset">Reset</button>
// 			</div>
// 			<div id="container"></div>
// 			<script>
// 				let renderer, graph, originalNodes;
// 				fetch('/graph').then(r => r.json()).then(data => {
// 					graph = window.graphology.from(data);
// 					originalNodes = Array.from(graph.nodes());
// 					// Assign random x/y if missing, and color/size by degree
// 					graph.forEachNode((node, attrs) => {
// 						if (typeof attrs.x !== 'number' || typeof attrs.y !== 'number') {
// 							graph.setNodeAttribute(node, 'x', Math.random());
// 							graph.setNodeAttribute(node, 'y', Math.random());
// 						}
// 						graph.setNodeAttribute(node, 'color', attrs.color || (graph.degree(node) > 2 ? '#f39c12' : '#3498db'));
// 						graph.setNodeAttribute(node, 'size', attrs.size || 8 + graph.degree(node));
// 					});
// 					renderer = new window.Sigma(graph, document.getElementById('container'));
// 				});

// 				// Filter functionality
// 				document.getElementById('filter').addEventListener('input', function(e) {
// 					const val = e.target.value.toLowerCase();
// 					if (!graph) return;
// 					graph.forEachNode((node, attrs) => {
// 						const visible = !val || (attrs.label && attrs.label.toLowerCase().includes(val));
// 						graph.setNodeAttribute(node, 'hidden', !visible);
// 					});
// 				});
// 				document.getElementById('reset').addEventListener('click', function() {
// 					if (!graph) return;
// 					graph.forEachNode((node) => graph.setNodeAttribute(node, 'hidden', false));
// 					document.getElementById('filter').value = '';
// 				});

// 				// Node click interaction
// 				document.addEventListener('DOMContentLoaded', () => {
// 					document.getElementById('container').addEventListener('click', (e) => {
// 						// Example: highlight node on click (Sigma 3 supports events)
// 						// You can add more advanced interactions here
// 					});
// 				});
// 			</script>
// 		</body>
// 		</html>
// 	`);
// });

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
	console.log(`Graph visualization server running at http://localhost:${PORT}`);
});

