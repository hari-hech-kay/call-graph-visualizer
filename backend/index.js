
import express from "express";
import fs from 'fs';
import { DirectedGraph } from 'graphology';
import graphml from 'graphology-graphml';
import cors from 'cors';
import { exec } from 'child_process';
import utils from 'util';

const execPromise = utils.promisify(exec);
let projects = [];
if (process.argv.length > 2) {
	console.log("Processing projects from file before starting server...");
	// Process paths from the text file on server start
	processProjectsFromFile();
}
else {
	console.log("Starting server directly...");
	startServer();
}


/**
 * Reads a text file with absolute paths (one per line) and calls runJar for each path.
 * @param {string} listFilePath - Path to the text file containing absolute paths
 */
async function processProjectsFromFile() {
	const listFilePath = './projects.txt';
	const paths = fs.readFileSync(listFilePath, 'utf-8')
		.split('\n')
		.map(line => line.trim())
		.filter(line => line.length > 0);
	console.log(`Found ${paths.length} projects from ${listFilePath}`);
	for (const path of paths) {
		await runJar(path);
	}

	startServer();
}

/**Function to run a jar file with two arguments 
 * @param {string} folderPath - Path to the GraphML file
*/
async function runJar(folderPath) {
	if (!fs.existsSync(folderPath)) {
		console.error(`Project path does not exist: ${folderPath}`);
		return;
	}
	//Extract folder name from path
	const folderName = folderPath.split(/[/\\]/).pop();
	const outputPath = `./backend/data/${folderName}`;
	//Create output directory if it doesn't exist
	if (!fs.existsSync(outputPath)) {
		fs.mkdirSync(outputPath, { recursive: true });
	}
	// Execute the jar file with the folderPath and outputPath as arguments

	const jarPath = './backend/parsers/call-hierarchy-1.0-SNAPSHOT.jar';
	const command = `java -jar ${jarPath} "${folderPath}" "${outputPath}"`;
	try {
		const { stdout, stderr } = await execPromise(command);
		if (stderr)
			console.error(`Project: ${folderName}. Jar stderr: ${error.message}`);
	} catch (error) {
		console.error(`Project: ${folderName}. Error executing jar: ${error.message}`);
		if (error.stderr)
			console.error(`Project: ${folderName}. Jar stderr: ${error.stderr}`);
	} finally {
		console.log(`Project: ${folderName}. Completed.`);
	}
	// console.log(`Jar output: ${stdout}`);

}


function startServer() {
	const app = express();
	app.use(cors());
	projects = [];
	projects.push(...fs.readdirSync('./backend/data').filter(f => fs.existsSync(`./backend/data/${f}/call_graph.graphml`)).map(f => f.split(/[/\\]/).pop()));
	console.log(`Available projects: ${projects.join(', ')}`);

	// Endpoint to get list of projects	
	app.get(`/projects`, (req, res) => {
		res.json(projects);
	});

	projects.forEach(project => {
		const graphPath = `./backend/data/${project}/call_graph.graphml`;
		if (fs.existsSync(graphPath)) {
			// Endpoints to get graph data as JSON
			app.get(`/${project}`, (req, res) => {
				// Export graphology graph to a format Sigma.js can use
				// We'll use the "graphology" format directly
				const graph = loadGraphml(graphPath);
				res.json(graph.export());
			});
		}
	});

	// Serve static files (for sigma.js, css, etc.)
	app.use(express.static('./backend/public'));

	const PORT = process.env.PORT || 3000;
	app.listen(PORT, () => {
		console.log(`Graph visualization server running at http://localhost:${PORT}`);
	});
}

/**
 * Loads a GraphML file and returns a graphology DirectedGraph instance.
 *
 * @param {string} filePath - Path to the GraphML file
 * @returns {DirectedGraph} - The loaded graphology DirectedGraph instance
 */
function loadGraphml(filePath) {
	const graphmlContent = fs.readFileSync(filePath, 'utf-8');
	var graph = graphml.parse(DirectedGraph, graphmlContent);
	console.log(`Loaded graph with ${graph.order} nodes and ${graph.size} edges.`);
	return graph;
}

