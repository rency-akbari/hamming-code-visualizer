let encodedData = [];
let currentErrorPos = -1;
let originalData = "";

function encodeData() {
    const input = document.getElementById('dataBits').value;
    if (!/^[01]{4,16}$/.test(input)) {
        showError("Invalid input! Please enter 4-16 binary digits (0/1)");
        return;
    }
    
    originalData = input; // Store the original data
    clearSteps();
    addStep(`📊 <strong>Starting Hamming Code Encoding Process</strong>`, 'header');
    addStep(`Original Data: <span class="highlight-data">${input}</span>`);
    
    const dataBits = input.split('').map(Number).reverse();
    
    // Calculate number of parity bits needed
    const m = dataBits.length;
    let r = 1;
    while (Math.pow(2, r) < m + r + 1) r++;
    
    addStep(`
        <div class="parameter-box">
            <div>Data Length (m): <strong>${m} bits</strong></div>
            <div>Number of parity bits needed (r): <strong>${r} bits</strong></div>
            <div>Total length of encoded data (m+r): <strong>${m+r} bits</strong></div>
            <div class="formula-explanation">
                <strong>Formula for calculating r:</strong> 2<sup>r</sup> ≥ m + r + 1
                <div class="formula-steps">
                    In this case: 2<sup>${r}</sup> = ${Math.pow(2, r)} ≥ ${m} + ${r} + 1 = ${m+r+1}
                </div>
                <div class="formula-note">
                    We need the smallest value of r that satisfies this inequality to ensure we have 
                    enough parity bits to detect and correct single-bit errors.
                </div>
            </div>
        </div>
    `);
    
    encodedData = hammingEncode(dataBits);
    currentErrorPos = -1;
    visualizeBits(encodedData);
    
    const encodedMessage = encodedData.join('').split('').reverse().join('');
    addStep(`🔒 <strong>Final Encoded Data:</strong> <span class="highlight-data">${encodedMessage}</span>`, 'success');
    
    // Add the message that would be received
    addStep(`📬 <strong>Message Received at Receiver:</strong> <span class="highlight-data">${encodedMessage}</span>`, 'success');
    addStep(`🔓 <strong>Original Data at Receiver:</strong> <span class="highlight-data">${originalData}</span>`, 'success');
}

function introduceError() {
    if (encodedData.length === 0) {
        showError("Please encode data first!");
        return;
    }
    
    const pos = parseInt(document.getElementById('errorPos').value) - 1;
    if (pos < 0 || pos >= encodedData.length) {
        showError(`Invalid error position! Choose 1-${encodedData.length}`);
        return;
    }
    
    clearSteps();
    addStep(`⚠️ <strong>Introducing an Error</strong>`, 'header');
    
    // Show the original encoded message before error
    const originalEncodedMessage = encodedData.join('').split('').reverse().join('');
    addStep(`Original Encoded Message: <span class="highlight-data">${originalEncodedMessage}</span>`);
    addStep(`Original bit at position ${pos + 1}: ${encodedData[pos]}`);
    
    encodedData[pos] ^= 1;
    
    addStep(`Flipped bit at position ${pos + 1} to: <span class="highlight-data">${encodedData[pos]}</span>`, 'error');
    
    // Show the encoded message after error
    const corruptedMessage = encodedData.join('').split('').reverse().join('');
    addStep(`🔴 <strong>Corrupted Message:</strong> <span class="highlight-data">${corruptedMessage}</span>`, 'error');
    addStep(`📬 <strong>Message Received at Receiver:</strong> <span class="highlight-data">${corruptedMessage}</span>`, 'error');
    
    // Display the original data that was sent
    addStep(`🔒 <strong>Original Data Sent:</strong> <span class="highlight-data">${originalData}</span>`, 'info');
    
    currentErrorPos = pos;
    visualizeBits(encodedData);
}

function calculateSyndrome() {
    let syndrome = 0;
    let parityResults = [];
    
    addStep(`<strong>Syndrome Calculation (Error Position Detection)</strong>`, 'header');
    
    for (let i = 0; i < Math.log2(encodedData.length); i++) {
        const parityPos = Math.pow(2, i);
        let parity = 0;
        let coveredBits = [];
        
        addStep(`<strong>Checking Parity Bit P${parityPos}</strong> (position ${parityPos})`);
        
        for (let j = parityPos - 1; j < encodedData.length; j++) {
            if (Math.floor((j + 1) / parityPos) % 2 === 1) {
                coveredBits.push({position: j+1, value: encodedData[j]});
                parity ^= encodedData[j];
            }
        }
        
        // Create detailed visual representation of which bits are involved
        let bitVisualization = '';
        let detailedCalc = '';
        
        if (coveredBits.length > 0) {
            // Create an equation with each bit clearly marked
            detailedCalc = coveredBits.map(bit => 
                `<span class="bit-in-calc">${bit.value}<sub>pos ${bit.position}</sub></span>`
            ).join(' ⊕ '); // XOR symbol
            
            bitVisualization = `
                <div class="bit-calculation">
                    <div class="bit-calc-equation">${detailedCalc} = ${parity}</div>
                </div>
            `;
        }
        
        // Create a calculation table
        let calcTable = `
            <table class="calculation-table">
                <thead>
                    <tr>
                        <th>Bit Position</th>
                        ${coveredBits.map(bit => `<th>${bit.position}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Bit Value</td>
                        ${coveredBits.map(bit => `<td>${bit.value}</td>`).join('')}
                    </tr>
                </tbody>
            </table>
            <div class="xor-result">
                XOR Result: <strong>${parity}</strong>
            </div>
        `;
        
        addStep(`
            <div class="calculation-box">
                <div class="covered-bits">Bits covered by P${parityPos}: ${coveredBits.map(b => b.position).join(', ')}</div>
                ${calcTable}
            </div>
        `, 'calculation');
        
        if (parity !== 0) {
            syndrome += parityPos;
            parityResults.push({position: parityPos, result: 1});
            addStep(`Parity check failed! Adding ${parityPos} to syndrome`, 'error');
        } else {
            parityResults.push({position: parityPos, result: 0});
            addStep(`Parity check passed!`, 'success');
        }
    }
    
    // Create a visual representation of the syndrome calculation
    let syndromeBits = [];
    for (let i = parityResults.length - 1; i >= 0; i--) {
        syndromeBits.push(parityResults[i].result);
    }
    
    addStep(`
        <div class="syndrome-calculation">
            <strong>Syndrome Calculation:</strong>
            <table class="syndrome-table">
                <tr>
                    <th>Parity Bit</th>
                    ${parityResults.map(p => `<th>P${p.position}</th>`).reverse().join('')}
                </tr>
                <tr>
                    <td>Result</td>
                    ${parityResults.map(p => `<td>${p.result}</td>`).reverse().join('')}
                </tr>
            </table>
            <div class="syndrome-result">
                Syndrome (binary): <strong>${syndromeBits.join('')}</strong><br>
                Syndrome (decimal): <strong>${syndrome}</strong>
            </div>
        </div>
    `, 'calculation');
    
    return syndrome;
}

function correctError() {
    if (encodedData.length === 0) {
        showError("Please encode data first!");
        return;
    }
    
    clearSteps();
    addStep(`🔍 <strong>Starting Error Detection and Correction</strong>`, 'header');
    
    // Show the received message at the beginning
    const receivedMessage = encodedData.join('').split('').reverse().join('');
    addStep(`📬 <strong>Message Received at Receiver:</strong> <span class="highlight-data">${receivedMessage}</span>`);
    
    const syndrome = calculateSyndrome();
    
    if (syndrome === 0) {
        addStep(`✅ <strong>No errors detected!</strong> All parity checks passed.`, 'success');
        
        // Extract and display the original data from the encoded message
        const extractedData = extractOriginalData(encodedData);
        addStep(`🔓 <strong>Original Data at Receiver:</strong> <span class="highlight-data">${extractedData}</span>`, 'success');
        return;
    }
    
    addStep(`🔎 <strong>Error located at position ${syndrome}</strong>`, 'error');
    addStep(`Current value at position ${syndrome}: ${encodedData[syndrome-1]}`);
    
    encodedData[syndrome-1] ^= 1;
    
    // Show the corrected encoded message
    const correctedMessage = encodedData.join('').split('').reverse().join('');
    addStep(`✓ Corrected value at position ${syndrome}: <span class="highlight-data">${encodedData[syndrome-1]}</span>`, 'success');
    addStep(`🔄 <strong>Corrected Encoded Message:</strong> <span class="highlight-data">${correctedMessage}</span>`, 'success');
    
    // Extract and display the original data from the corrected message
    const extractedData = extractOriginalData(encodedData);
    addStep(`🔓 <strong>Original Data at Receiver:</strong> <span class="highlight-data">${extractedData}</span>`, 'success');
    
    addStep(`✅ <strong>Error successfully corrected!</strong>`, 'success');
    
    visualizeBits(encodedData);
    highlightCorrectedBit(syndrome-1);
    currentErrorPos = -1;
}

// Function to extract the original data from the encoded message
function extractOriginalData(encoded) {
    const dataBits = [];
    
    for (let i = 0; i < encoded.length; i++) {
        // If position is not a power of 2, it's a data bit
        if (!isPowerOfTwo(i + 1)) {
            dataBits.push(encoded[i]);
        }
    }
    
    // Return the data bits in the correct order (MSB to LSB)
    return dataBits.join('').split('').reverse().join('');
}

function hammingEncode(data) {
    const m = data.length;
    let r = 1;
    while (Math.pow(2, r) < m + r + 1) r++;
    
    addStep(`<strong>Placing Data Bits in their Positions</strong>`, 'header');
    
    const encoded = [];
    let dataIndex = 0;
    
    // First create visual representation of bit positions
    let positionTable = `
        <table class="position-table">
            <tr>
                <th>Position</th>
    `;
    
    for (let i = 1; i <= m + r; i++) {
        positionTable += `<th>${i}</th>`;
    }
    
    positionTable += `</tr><tr><td>Type</td>`;
    
    for (let i = 1; i <= m + r; i++) {
        if ((i & (i - 1)) === 0) {
            positionTable += `<td class="parity-cell">P${i}</td>`;
        } else {
            positionTable += `<td class="data-cell">D${i}</td>`;
        }
    }
    
    positionTable += `</tr></table>`;
    
    addStep(`
        <div class="position-layout">
            ${positionTable}
            <div class="position-note">P = Parity Bit, D = Data Bit</div>
        </div>
    `);
    
    // First create the structure with data bits in correct positions
    for (let i = 1; i <= m + r; i++) {
        if ((i & (i - 1)) === 0) {
            // This is a parity bit position (power of 2)
            encoded.push(0); // Initially set to 0
            addStep(`Position ${i}: Reserved for parity bit P${i}`, 'info');
        } else {
            // This is a data bit position
            const dataBit = data[dataIndex];
            encoded.push(dataBit);
            addStep(`Position ${i}: Data bit D${dataIndex+1} = ${dataBit}`, 'info');
            dataIndex++;
        }
    }
    
    addStep(`<strong>Calculating Parity Bits</strong>`, 'header');
    
    // Then calculate each parity bit
    for (let i = 0; i < r; i++) {
        const parityPos = Math.pow(2, i);
        let parity = 0;
        const coverage = [];
        let coveredBitsWithValues = [];
        
        for (let j = parityPos - 1; j < encoded.length; j++) {
            if (Math.floor((j + 1) / parityPos) % 2 === 1) {
                if (j !== parityPos - 1) {
                    parity ^= encoded[j];
                    coverage.push(j + 1);
                    coveredBitsWithValues.push({position: j+1, value: encoded[j]});
                }
            }
        }
        
        encoded[parityPos - 1] = parity;
        
        // Create detailed visual representation
        let bitCalcTable = `
            <table class="calculation-table">
                <thead>
                    <tr>
                        <th>Bit Position</th>
                        ${coveredBitsWithValues.map(bit => `<th>${bit.position}</th>`).join('')}
                        <th>P${parityPos}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Bit Value</td>
                        ${coveredBitsWithValues.map(bit => `<td>${bit.value}</td>`).join('')}
                        <td class="result">${parity}</td>
                    </tr>
                </tbody>
            </table>
        `;
        
        // Show calculation details
        let calcString = coveredBitsWithValues.map(bit => `${bit.value}`).join(' ⊕ ');
        if (calcString === '') calcString = '0';
        
        addStep(`
            <div class="calculation-box">
                <div class="calculation-title">Parity Bit P${parityPos} (Position ${parityPos})</div>
                <div class="covered-bits">Covers positions: ${coverage.join(', ')}</div>
                ${bitCalcTable}
                <div class="equation">Calculation: ${calcString} = ${parity}</div>
            </div>
        `, 'calculation');
    }
    
    return encoded;
}

function visualizeBits(bits) {
    const container = document.getElementById('visualization');
    container.innerHTML = '<h3 style="text-align: center; color: #2c3e50;">Encoded Data (MSB to LSB)</h3>';
    const bitsDiv = document.createElement('div');
    bitsDiv.className = 'bits-container';

    const totalBits = bits.length;
    bits.slice().reverse().forEach((bit, displayIndex) => {
        const actualIndex = totalBits - displayIndex - 1;
        const position = actualIndex + 1;
        const isParity = isPowerOfTwo(position);
        const isError = position === (currentErrorPos + 1);
        
        const bitDiv = document.createElement('div');
        bitDiv.className = `bit ${isParity ? 'parity-bit' : 'data-bit'} ${isError ? 'error-bit' : ''}`;
        bitDiv.setAttribute('data-position', position);
        
        bitDiv.innerHTML = `
            <div>${bit}</div>
            <div class="bit-index">${isParity ? 'P' : 'D'}${position}</div>
        `;
        
        bitsDiv.appendChild(bitDiv);
    });
    
    container.appendChild(bitsDiv);
    
    // Add bit position indicator
    const positionDiv = document.createElement('div');
    positionDiv.className = 'bit-positions';
    positionDiv.innerHTML = `<p>Position numbers run from right to left (1 to ${totalBits})</p>`;
    container.appendChild(positionDiv);
}

function highlightCorrectedBit(pos) {
    const bits = document.getElementsByClassName('bit');
    const targetIndex = encodedData.length - pos - 1;
    bits[targetIndex].classList.add('highlight');
    setTimeout(() => {
        bits[targetIndex].classList.remove('highlight');
        bits[targetIndex].classList.add('corrected-bit');
    }, 2000);
}

function addStep(message, type = 'normal') {
    const stepsDiv = document.getElementById('steps');
    const step = document.createElement('div');
    step.className = `step step-${type}`;
    step.innerHTML = message;
    stepsDiv.appendChild(step);
    stepsDiv.scrollTop = stepsDiv.scrollHeight;
}

function clearSteps() {
    const stepsDiv = document.getElementById('steps');
    stepsDiv.innerHTML = '';
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error';
    errorDiv.textContent = message;
    document.body.prepend(errorDiv);
    setTimeout(() => errorDiv.remove(), 3000);
}

function isPowerOfTwo(n) {
    return n !== 0 && (n & (n - 1)) === 0;
}