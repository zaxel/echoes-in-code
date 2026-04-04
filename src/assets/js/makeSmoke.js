import { clearMatrix, matrixStart } from "../matrix";

export const makeSmoke = (blockquote, figcaption) => {
    const wordedP = document.createElement('p');
    let delayBeforeNextLoop = 1000;
    const p = blockquote.firstElementChild;
    let spanWord = null;
    const createSpanWord = () => {
        spanWord = document.createElement('span');
        spanWord.classList.add('word');
    }
    createSpanWord();
    for (let i = 0; i < p.children.length; i++) {
        delayBeforeNextLoop += 100;
        let span = p.children[i].cloneNode(true);
        span.classList.add('smoke');
        span.style.animationDelay = i * .1 + 's';
        spanWord.append(span);
        if (p.children[i].innerHTML === ' ') {
            // console.log(66)
            wordedP.append(spanWord);
            wordedP.append(document.createTextNode(' '));
            createSpanWord();
        }
    }
    wordedP.append(spanWord);
    p.remove();
    blockquote.append(wordedP);
    const author = figcaption.firstElementChild;
    author.style.transition = 'all 0.5s linear';
    author.classList.add('hide');
    setTimeout(() => {
        clearMatrix();
        matrixStart();
    }, delayBeforeNextLoop);
}