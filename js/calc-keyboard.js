// Keyboard support for the Standard and Scientific calculators.
// A key "clicks" the button with the matching label in the open calculator.
(function () {
    // key -> possible button labels (lower case)
    const keys = {
        '+': ['+'], '-': ['-'], '*': ['×', '*'], 'x': ['×', '*'], '/': ['÷', '/'],
        '.': ['.'], ',': ['.'], '=': ['='], 'Enter': ['='],
        'Escape': ['ac', 'c', 'clear'], 'Delete': ['ac', 'c', 'clear'],
        'Backspace': ['⌫', 'del', '←'], '%': ['%'],
        // scientific
        '(': ['('], ')': [')'], '^': ['^', 'xʸ', 'x^y', 'yˣ'], '!': ['!', 'n!', 'x!'],
        's': ['sin'], 'c': ['cos'], 't': ['tan'], 'l': ['log'], 'n': ['ln'],
        'r': ['√', '√x', 'sqrt'], 'p': ['π', 'pi'], 'e': ['e']
    };
    for (let d = 0; d <= 9; d++) keys[d] = [String(d)];

    const label = b => b.textContent.trim().replace(/−/g, '-').toLowerCase();

    document.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.target.closest('input, textarea, select')) return;   // typing in a box

        const panel = document.querySelector('.calc-panel.active');
        const wanted = keys[e.key] || keys[e.key.toLowerCase()];
        if (!panel || !wanted) return;

        const buttons = [...panel.querySelectorAll('button')];
        const button = buttons.find(b => wanted.includes(label(b)));

        if (button) {
            e.preventDefault();
            button.click();
            button.style.filter = 'brightness(0.8)';   // show which button was pressed
            setTimeout(() => button.style.filter = '', 120);
        } else if (e.key === 'Backspace' && panel.id === 'panel-standard') {
            // the Standard calculator has no delete button
            e.preventDefault();
            if (!stdFresh) {
                stdVal = stdVal.slice(0, -1);
                if (stdVal === '' || stdVal === '-') stdVal = '0';
                stdD().textContent = stdVal;
            }
        }
    });
})();
