const gallery = document.getElementById('gallery');
const photoUpload = document.getElementById('photoUpload');
const clearBtn = document.getElementById('clearAllBtn');
const loadingOverlay = document.getElementById('loadingOverlay');

let photos = [];

// Load from localStorage on page load
window.addEventListener('DOMContentLoaded', () => {
  const savedPhotos = localStorage.getItem('photoGallery');
  if (savedPhotos) {
    photos = JSON.parse(savedPhotos);
    displayPhotos();
  }
});

// Save to localStorage
function saveToLocalStorage() {
  localStorage.setItem('photoGallery', JSON.stringify(photos));
}

// Resize image before display/storage
function resizeImage(file, maxWidth = 600, maxHeight = 400, callback) {
  const reader = new FileReader();
  reader.onload = function (event) {
    const img = new Image();
    img.onload = function () {
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const resizedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
      callback(resizedDataUrl);
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
}

// Handle photo upload with loading overlay & 3-second delay
photoUpload.addEventListener('change', (event) => {
  const file = event.target.files[0];

  if (file && file.type.startsWith('image/')) {
    loadingOverlay.style.display = 'flex';  // Show loading overlay

    setTimeout(() => {
      resizeImage(file, 600, 400, (resizedBase64) => {
        const photoData = {
          id: Date.now(),
          imageUrl: resizedBase64,
          comments: []
        };
        photos.unshift(photoData);
        saveToLocalStorage();
        displayPhotos();
        loadingOverlay.style.display = 'none';  // Hide loading overlay
        photoUpload.value = ''; // Reset file input so same file can be uploaded again
      });
    }, 3000);  // Simulate 3 second loading
  }
});

// Clear All Button
clearBtn.addEventListener('click', () => {
  if (confirm('Are you sure you want to delete all photos, comments, and ratings?')) {
    localStorage.removeItem('photoGallery');
    photos = [];
    displayPhotos();
  }
});

// Helper: calculate average rating
function getAverageRating(photo) {
  if (!photo.comments || photo.comments.length === 0) return 0;
  const sum = photo.comments.reduce((acc, cmt) => acc + parseInt(cmt.rating), 0);
  return sum / photo.comments.length;
}

// Display photos sorted by average rating
function displayPhotos() {
  photos.sort((a, b) => getAverageRating(b) - getAverageRating(a));
  gallery.innerHTML = '';

  photos.forEach((photo) => {
    const card = document.createElement('div');
    card.className = 'photo-card';

    const img = document.createElement('img');
    img.src = photo.imageUrl;
    img.alt = 'Uploaded image';
    card.appendChild(img);

    const commentSection = document.createElement('div');
    commentSection.className = 'comment-section';

    // Display average rating
    const avgRating = getAverageRating(photo);
    const avgRatingEl = document.createElement('p');
    avgRatingEl.className = 'rating';
    avgRatingEl.innerText = `Average Rating: ${avgRating ? avgRating.toFixed(1) : 'N/A'}/5`;
    commentSection.appendChild(avgRatingEl);

    // List all comments
    photo.comments.forEach((cmt) => {
      const commentEl = document.createElement('div');
      commentEl.className = 'comment';

      // Show rating
      let innerHTML = `<span class="rating">Rating: ${cmt.rating}/5</span><br>`;

      // Show text comment if present
      if (cmt.text) {
        innerHTML += `<p>${cmt.text}</p>`;
      }

      // Show audio player if present
      if (cmt.audio) {
        innerHTML += `<audio controls src="${cmt.audio}"></audio>`;
      }

      commentEl.innerHTML = innerHTML;
      commentSection.appendChild(commentEl);
    });

    // Comment Form with star rating and audio recording
    const form = document.createElement('form');
    form.className = 'comment-form';

    // Stars container
    const starsContainer = document.createElement('div');
    starsContainer.className = 'stars';

    // Hidden input for rating
    const ratingInput = document.createElement('input');
    ratingInput.type = 'hidden';
    ratingInput.name = 'rating';
    ratingInput.required = true;
    ratingInput.value = 0;

    // Create 5 stars
    for (let i = 1; i <= 5; i++) {
      const star = document.createElement('span');
      star.className = 'star';
      star.dataset.value = i;
      star.innerHTML = '☆'; // empty star

      // Hover effect
      star.addEventListener('mouseenter', () => {
        highlightStars(starsContainer, i);
      });

      star.addEventListener('mouseleave', () => {
        highlightStars(starsContainer, ratingInput.value);
      });

      // Click sets rating
      star.addEventListener('click', () => {
        ratingInput.value = i;
        highlightStars(starsContainer, i);
      });

      starsContainer.appendChild(star);
    }

    starsContainer.addEventListener('mouseleave', () => {
      highlightStars(starsContainer, ratingInput.value);
    });

    // Textarea for comment
    const textarea = document.createElement('textarea');
    textarea.placeholder = 'Leave a text comment (optional)...';
    textarea.rows = 2;

    // Audio record controls
    const audioControls = document.createElement('div');
    audioControls.style.margin = '8px 0';
    audioControls.style.display = 'flex';
    audioControls.style.alignItems = 'center';
    audioControls.style.gap = '10px';

    const recordBtn = document.createElement('button');
    recordBtn.type = 'button';
    recordBtn.textContent = '🎤 Record';
    recordBtn.style.cursor = 'pointer';

    const stopBtn = document.createElement('button');
    stopBtn.type = 'button';
    stopBtn.textContent = '⏹ Stop';
    stopBtn.style.cursor = 'pointer';
    stopBtn.disabled = true;

    const audioPreview = document.createElement('audio');
    audioPreview.controls = true;
    audioPreview.style.display = 'none';
    audioPreview.style.maxWidth = '100%';

    audioControls.appendChild(recordBtn);
    audioControls.appendChild(stopBtn);
    audioControls.appendChild(audioPreview);

    // Variables for MediaRecorder
    let mediaRecorder;
    let audioChunks = [];

    // Start recording
    recordBtn.addEventListener('click', async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('Audio recording is not supported in your browser.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];

        mediaRecorder.ondataavailable = e => {
          audioChunks.push(e.data);
        };

        mediaRecorder.onstop = () => {
          const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
          const audioUrl = URL.createObjectURL(audioBlob);
          audioPreview.src = audioUrl;
          audioPreview.style.display = 'block';

          // Save the audio data as base64 string
          const reader = new FileReader();
          reader.onloadend = () => {
            form.dataset.audioBase64 = reader.result;
          };
          reader.readAsDataURL(audioBlob);
        };

        mediaRecorder.start();
        recordBtn.disabled = true;
        stopBtn.disabled = false;
        audioPreview.style.display = 'none';
        form.dataset.audioBase64 = ''; // Clear previous audio
      } catch (err) {
        alert('Could not start audio recording: ' + err.message);
      }
    });

    // Stop recording
    stopBtn.addEventListener('click', () => {
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        recordBtn.disabled = false;
        stopBtn.disabled = true;
      }
    });

    // Submit button
    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.textContent = 'Submit';

    form.appendChild(starsContainer);
    form.appendChild(ratingInput);
    form.appendChild(textarea);
    form.appendChild(audioControls);
    form.appendChild(submitBtn);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const rating = parseInt(ratingInput.value);
      const commentText = textarea.value.trim();
      const audioBase64 = form.dataset.audioBase64 || '';

      if (rating > 0 && (commentText || audioBase64)) {
        photo.comments.push({
          rating,
          text: commentText || '',
          audio: audioBase64 || ''
        });
        saveToLocalStorage();
        displayPhotos();
      } else {
        alert('Please select a star rating and provide either a text comment or record audio.');
      }
    });

    card.appendChild(commentSection);
    card.appendChild(form);
    gallery.appendChild(card);
  });
}

// Helper to highlight stars up to given rating
function highlightStars(container, rating) {
  const stars = container.querySelectorAll('.star');
  stars.forEach((star) => {
    if (parseInt(star.dataset.value) <= rating) {
      star.textContent = '★'; // filled star
      star.style.color = '#f5a623'; // gold
    } else {
      star.textContent = '☆'; // empty star
      star.style.color = '#aaa';
    }
  });
}
