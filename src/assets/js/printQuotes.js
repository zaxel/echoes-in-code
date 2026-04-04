import { quotes } from "../const/quotes";
import { printMatrix } from "./printMatrix";

export const printQuotes = () => {
    const pBySymbols = document.createElement('p');
    const pByWords = document.createElement('p');
    const setQuotePosition = (figure) => {
        const left = Math.floor(Math.random() * (window.innerWidth - figure.offsetWidth));
        const top = Math.floor(Math.random() * (window.innerHeight - figure.offsetHeight));
        figure.style.left = left + 'px';
        figure.style.top = top + 'px';
    }
    const getSymbolsPositions = (figure) => {
        let index = 0;
        const symbolsPositions = []; //index, isWhiteSpace, x, y, right, bottom
        const p = figure.firstElementChild.firstElementChild.children;
        for (let span of p) {
            const curElMetric = span.getBoundingClientRect();
            symbolsPositions.push([index, span.innerHTML === ' ', curElMetric.x, curElMetric.y, curElMetric.right, curElMetric.bottom]);
            index++;
        }
        return symbolsPositions;
    }
    const getRandom = () => {
        return Math.floor(Math.random() * quotes.length);
    }
    const printSymbols = (quoteIndex) => {
        const redSymbols = [];

        const createPBySymbols = () => {
            let span = document.createElement('span');
            let spacesCount = 0;
            let isRedSymbol = false;
            span.textContent = '“';
            span.classList.add('hide');
            pBySymbols.append(span);
            if (quotes[quoteIndex].redWords.includes(spacesCount)) {
                isRedSymbol = true;
            }
            for (let i = 0; i < quotes[quoteIndex].phrase.length; i++) {
                // char of quotes[quoteIndex].phrase
                if (quotes[quoteIndex].phrase[i] === ' ') {
                    isRedSymbol = false;
                    spacesCount++;
                    if (quotes[quoteIndex].redWords.includes(spacesCount)) {
                        isRedSymbol = true;
                    }
                }
                let span = document.createElement('span');
                span.textContent = quotes[quoteIndex].phrase[i];
                span.classList.add('hide');
                if (isRedSymbol && quotes[quoteIndex].phrase[i] !== ' ') {
                    span.classList.add('red');
                    redSymbols.push(i);
                }
                pBySymbols.append(span);
            }
            isRedSymbol = false;
            let spanEnd = document.createElement('span');
            spanEnd.textContent = '”';
            spanEnd.classList.add('hide');
            pBySymbols.append(spanEnd);
        }
        const createPByWords = () => {
            const span = document.createElement('span');
            span.textContent = '“';
            span.classList.add('glitch');
            span.style.setProperty("--content", `'${span.innerHTML}'`);
            pByWords.append(span);
            const words = quotes[quoteIndex].phrase.split(' ');
            for (let i = 0; i < words.length; i++) {
                const span = document.createElement('span');
                span.textContent = words[i];
                span.classList.add('glitch');
                span.style.setProperty("--content", `'${span.innerHTML}'`);
                if (quotes[quoteIndex].redWords.includes(i)) {
                    span.classList.add('red');
                    span.style.setProperty("--color", "red");
                    span.style.setProperty("--content", `'${span.innerHTML}'`);
                }
                pByWords.append(span);
                if (i === words.length - 1) break;
                pByWords.append(document.createTextNode(' '));
            }
            const spanEnd = document.createElement('span');
            spanEnd.textContent = '”';
            spanEnd.classList.add('glitch');
            spanEnd.style.setProperty("--content", `'${span.innerHTML}'`);
            pByWords.append(spanEnd);
        }
        createPBySymbols();
        createPByWords(); //used by glitch effect css
        return [pBySymbols, redSymbols];
    }
    const addElement = () => {
        const quoteIndex = getRandom();
        const figure = document.createElement('figure');
        const blockquote = document.createElement('blockquote');
        const [pBySymbols, redSymbols] = printSymbols(quoteIndex);
        blockquote.append(pBySymbols);
        const figcaption = document.createElement('figcaption');
        const cite = document.createElement('cite');
        cite.innerHTML = '- ' + quotes[quoteIndex].author;
        figcaption.append(cite);
        figcaption.classList.add('hide-author');
        figure.append(blockquote, figcaption);
        matrix.prepend(figure);
        setQuotePosition(figure);
        const symbolsPositions = getSymbolsPositions(figure);
        printMatrix(figure, symbolsPositions, redSymbols, figcaption, blockquote, pByWords);
    }
    addElement();
}