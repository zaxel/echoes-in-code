import { quotes } from "./const/quotes.js";
import { printQuotes } from "./js/printQuotes.js";

let matrix = document.body.querySelector('.matrix');

export const clearMatrix = () => {
    matrix.firstElementChild?.remove();
    matrix.lastElementChild?.remove();
}
export const matrixStart = () => {
    printQuotes();
}
const matrixStop = () => {
    clearMatrix();
}
printQuotes();
