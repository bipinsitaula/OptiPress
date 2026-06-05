document.addEventListener('DOMContentLoaded', () => {
    const qualitySlider = document.getElementById('quality-slider');
    const qualityVal = document.getElementById('quality-val');
    const formatSelect = document.getElementById('format-select');
    const maxWidthInput = document.getElementById('max-width');
    const maxHeightInput = document.getElementById('max-height');
    const resetBtn = document.getElementById('reset-btn');
    
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const selectFilesBtn = document.getElementById('select-files-btn');
    const compressBtn = document.getElementById('compress-btn');
    const statusText = document.getElementById('upload-status-text');
    let pendingFiles = [];
    
    const resultsArea = document.getElementById('results-area');

    // Update quality badge
    qualitySlider.addEventListener('input', (e) => {
        qualityVal.textContent = `${e.target.value}%`;
    });

    // Reset defaults
    resetBtn.addEventListener('click', () => {
        qualitySlider.value = 85;
        qualityVal.textContent = '85%';
        formatSelect.value = 'original';
        maxWidthInput.value = '';
        maxHeightInput.value = '';
    });

    // File selection
    selectFilesBtn.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', handleFiles);

    // Drag and drop events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.remove('dragover');
        }, false);
    });

    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles({ target: { files } });
    }, false);

    function handleFiles(e) {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;
        
        if (files.length > 20) {
            alert('Please select up to 20 files only.');
            return;
        }

        // Check file sizes
        for (let file of files) {
            if (file.size > 50 * 1024 * 1024) {
                alert(`File ${file.name} is too large. Max 50MB per file.`);
                return;
            }
        }

        pendingFiles = files;
        statusText.textContent = `${files.length} file(s) ready. Click 'Compress Images' to begin.`;
        compressBtn.classList.remove('hidden');
    }

    compressBtn.addEventListener('click', () => {
        if (pendingFiles.length > 0) {
            uploadAndCompress(pendingFiles);
        }
    });

    async function uploadAndCompress(files) {
        const formData = new FormData();
        
        files.forEach(file => {
            formData.append('images', file);
        });

        formData.append('quality', qualitySlider.value);
        formData.append('format', formatSelect.value);
        
        if (maxWidthInput.value) formData.append('maxWidth', maxWidthInput.value);
        if (maxHeightInput.value) formData.append('maxHeight', maxHeightInput.value);

        const originalCompressText = compressBtn.textContent;
        compressBtn.textContent = 'Processing...';
        compressBtn.disabled = true;
        selectFilesBtn.disabled = true;

        showToast('Upload Started', 'Processing your images...', 'info');

        try {
            const response = await fetch('/compress', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) throw new Error('Compression failed');

            const data = await response.json();
            
            if (data.success) {
                displayResults(data.images);
                showToast('Compression Complete', 'Successfully compressed images!', 'success');
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Error:', error);
            alert('An error occurred during compression.');
        } finally {
            compressBtn.textContent = originalCompressText;
            compressBtn.disabled = false;
            compressBtn.classList.add('hidden');
            selectFilesBtn.disabled = false;
            fileInput.value = ''; // Reset input
            pendingFiles = [];
            statusText.textContent = 'Up to 20 files at once. Max 50MB per file.';
        }
    }

    function displayResults(images) {
        resultsArea.innerHTML = '<h3>Compression Results</h3>';
        
        images.forEach(img => {
            const sizeKB = (img.size / 1024).toFixed(2);
            
            const resultItem = document.createElement('div');
            resultItem.className = 'result-item';
            
            resultItem.innerHTML = `
                <div class="result-info">
                    <span class="result-name">${img.originalName}</span>
                    <span class="result-size">New size: ${sizeKB} KB</span>
                </div>
                <a href="data:${img.mimetype};base64,${img.data}" download="optimized_${img.originalName}" class="download-link">Download</a>
            `;
            
            resultsArea.appendChild(resultItem);
        });
        
        resultsArea.classList.remove('hidden');
    }

    function showToast(title, message, type = 'info') {
        const toastContainer = document.getElementById('toast-container');
        if (!toastContainer) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'info';
        if (type === 'success') icon = 'check_circle';

        toast.innerHTML = `
            <span class="material-symbols-outlined toast-icon">${icon}</span>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
        `;

        toastContainer.appendChild(toast);

        // Animate in
        setTimeout(() => {
            toast.classList.add('show');
        }, 10);

        // Remove after 3 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3000);
    }
});
