import { makeSmoke } from "./makeSmoke";

export const makeGlitch = (blockquote, figcaption, pByWords) => {
    const glitchDuration = 6000;
    const p = blockquote.firstElementChild;
    const author = figcaption.firstElementChild;
    const stopGlitch = (glitchDuration) => {
        const removeGlitchClass = () => {
            for (let span of p.children) {
                span.classList.remove('hide');

            }
            blockquote.firstElementChild.remove();
            blockquote.append(p);
            author.classList.remove('glitch');

            makeSmoke(blockquote, figcaption);
        }
        setTimeout(removeGlitchClass, glitchDuration)
    }
    p.remove();
    blockquote.append(pByWords);
    author.style.setProperty("--content", `'${author.innerHTML}'`);
    author.classList.add('glitch');
    author.classList.add('glitch-author');
    stopGlitch(glitchDuration);
}