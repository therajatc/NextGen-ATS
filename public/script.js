const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const jobDescription = document.getElementById('jobDescription');

// UI Sections
const uploadSection = document.getElementById('uploadSection');
const loadingSection = document.getElementById('loadingSection');
const resultsSection = document.getElementById('resultsSection');
const loadingText = document.getElementById('loadingText');

// Drag and Drop Events
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.type === "application/pdf") {
        processFile(file);
    } else {
        alert("Please upload a PDF file.");
    }
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) processFile(file);
});

async function processFile(file) {
    uploadSection.classList.add('hidden');
    loadingSection.classList.remove('hidden');
    
    try {
        // Step 1: Extract Text from PDF
        loadingText.innerText = "Extracting text from PDF...";
        const resumeText = await extractTextFromPDF(file);
        
        // Step 2: Send to API
        loadingText.innerText = "Analyzing via Gemini AI...";
        const jdText = jobDescription.value;
        const analysisResult = await analyzeResume(resumeText, jdText);
        
        // Step 3: Render Results
        displayResults(analysisResult);

    } catch (error) {
        console.error(error);
        alert("Error processing document. Check console for details.");
        resetApp();
    }
}

async function extractTextFromPDF(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = "";
    
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(" ");
        fullText += pageText + "\n";
    }
    return fullText;
}

// ==========================================
// API INTEGRATION
// ==========================================
async function analyzeResume(resumeText, jdText) {
    // We are now making a REAL BACKEND CALL to our local server
    const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: resumeText, jobDescription: jdText })
    });
    return await response.json();
}

function displayResults(data) {
    loadingSection.classList.add('hidden');
    resultsSection.classList.remove('hidden');

    // Set Score
    const scoreCircle = document.getElementById('scoreCircle');
    document.getElementById('scoreValue').innerText = data.score;
    
    // Set colors based on score
    if (data.score >= 80) {
        scoreCircle.style.borderColor = "var(--success)";
        document.getElementById('scoreValue').style.color = "var(--success)";
    } else if (data.score >= 60) {
        scoreCircle.style.borderColor = "var(--warning)";
        document.getElementById('scoreValue').style.color = "var(--warning)";
    } else {
        scoreCircle.style.borderColor = "var(--danger)";
        document.getElementById('scoreValue').style.color = "var(--danger)";
    }

    // Set Verdict
    const verdictEl = document.getElementById('verdictText');
    verdictEl.innerText = data.decision === "SELECT" ? "Status: SHORTLISTED" : "Status: REJECTED";
    verdictEl.className = `verdict ${data.decision.toLowerCase()}`;

    // Populate Lists
    document.getElementById('strengthsList').innerHTML = data.strengths.map(s => `<li>${s}</li>`).join('');
    document.getElementById('missingList').innerHTML = data.missingKeywords.map(k => `<li>${k}</li>`).join('');
    document.getElementById('aiSuggestionText').innerText = data.suggestions;
}

function resetApp() {
    resultsSection.classList.add('hidden');
    loadingSection.classList.add('hidden');
    uploadSection.classList.remove('hidden');
    fileInput.value = '';
}