const board = document.querySelector('.board');
const blockwidth = 30;
const blockheight = 30;

function buildGrid() {
    // clear existing blocks
    board.innerHTML = '';

    const cols = Math.floor(board.clientWidth / blockwidth) || 0;
    const rows = Math.floor(board.clientHeight / blockheight) || 0;

    const total = rows * cols;
    for (let i = 0; i < total; i++) {
        const block = document.createElement('div');
        block.classList.add('block');
        board.appendChild(block);
    }
}

window.addEventListener('load', buildGrid);
window.addEventListener('resize', () => {
    // rebuild on resize to keep grid in sync
    requestAnimationFrame(buildGrid);
});