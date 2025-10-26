
import { EdgeClampedProgram } from "sigma/rendering";
import FRAGMENT_SHADER_SOURCE from "./frag-dotted.glsl";
import VERTEX_SHADER_SOURCE from "./vert.glsl";

const { UNSIGNED_BYTE, FLOAT } = WebGLRenderingContext;

const UNIFORMS = [
    "u_matrix",
    "u_zoomRatio",
    "u_sizeRatio",
    "u_correctionRatio",
    "u_pixelRatio",
    "u_feather",
    "u_minEdgeThickness",
    "u_lengthToThicknessRatio",
] as const;


export class DottedEdgeClampedProgram extends EdgeClampedProgram {
    getDefinition() {
        return {
            VERTICES: 6,
            VERTEX_SHADER_SOURCE: VERTEX_SHADER_SOURCE,
            FRAGMENT_SHADER_SOURCE: FRAGMENT_SHADER_SOURCE,
            METHOD: WebGLRenderingContext.TRIANGLES,
            UNIFORMS,
            ATTRIBUTES: [
                { name: "a_positionStart", size: 2, type: FLOAT },
                { name: "a_positionEnd", size: 2, type: FLOAT },
                { name: "a_normal", size: 2, type: FLOAT },
                { name: "a_color", size: 4, type: UNSIGNED_BYTE, normalized: true },
                { name: "a_id", size: 4, type: UNSIGNED_BYTE, normalized: true },
                { name: "a_radius", size: 1, type: FLOAT },
            ],
            CONSTANT_ATTRIBUTES: [
                // If 0, then position will be a_positionStart
                // If 1, then position will be a_positionEnd
                { name: "a_positionCoef", size: 1, type: FLOAT },
                { name: "a_normalCoef", size: 1, type: FLOAT },
                { name: "a_radiusCoef", size: 1, type: FLOAT },
            ],
            CONSTANT_DATA: [
                [0, 1, 0],
                [0, -1, 0],
                [1, 1, 1],
                [1, 1, 1],
                [0, -1, 0],
                [1, -1, -1],
            ],
        };

    };
}