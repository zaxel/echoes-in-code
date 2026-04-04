import { quotes } from "./const/quotes.js";
import { printQuotes } from "./js/printQuotes.js";

let matrix = document.body.querySelector('.matrix');

export const clearMatrix = () => {
    matrix.firstElementChild?.remove();
    const canvases = matrix.querySelectorAll("canvas");
    Array.from(canvases).forEach(el=>el.remove());
}
export const matrixStart = () => {
    printQuotes();
}
const matrixStop = () => {
    clearMatrix();
}
printQuotes();
