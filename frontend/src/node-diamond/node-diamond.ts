import { NodeSquareProgram } from "@sigma/node-square";
import FRAGMENT_SHADER_SOURCE from "./shader-frag.ts";
import VERTEX_SHADER_SOURCE from "./shader-vert.ts";

const { UNSIGNED_BYTE, FLOAT } = WebGLRenderingContext;
const PI = Math.PI;
const UNIFORMS = ["u_sizeRatio", "u_correctionRatio", "u_cameraAngle", "u_matrix"] as const;

export class NodeDiamondProgram extends NodeSquareProgram {


    getDefinition() {
        return {
            VERTICES: 6,
            VERTEX_SHADER_SOURCE: VERTEX_SHADER_SOURCE,
            FRAGMENT_SHADER_SOURCE: FRAGMENT_SHADER_SOURCE,
            METHOD: WebGLRenderingContext.TRIANGLES,
            UNIFORMS,
            ATTRIBUTES: [
                { name: "a_position", size: 2, type: FLOAT },
                { name: "a_size", size: 1, type: FLOAT },
                { name: "a_color", size: 4, type: UNSIGNED_BYTE, normalized: true },
                { name: "a_id", size: 4, type: UNSIGNED_BYTE, normalized: true },
            ],
            CONSTANT_ATTRIBUTES: [{ name: "a_angle", size: 1, type: FLOAT }],
            CONSTANT_DATA: [[0], [PI / 2], [PI], [PI], [-PI / 2], [0]],
        };
    }
}