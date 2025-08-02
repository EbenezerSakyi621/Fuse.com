const ADMIN_PASSWORD = "kofisakyiking"; // Change this to your own secure password

const authOverlay = document.getElementById('authOverlay');
const loginBtn = document.getElementById('loginBtn');
const passwordInput = document.getElementById('adminPassword');
const errorDisplay = document.getElementById('authError');
const mainContent = document.querySelector('main');
const adminGallery = document.getElementById('adminGallery');

let photos = [];

// Authenticate admin
loginBtn.addEventListener('click', () => {
  const entered = passwordInput.value.trim();
  if (entered === ADMIN_PASSWORD) {
    authOverlay.style.display = 'none';
    mainContent.style.display = 'block';
    loadPhotos();
  } else {
    errorDisplay.textContent = "❌ Incorrect password.";
  }
});

// Load photo data from localStorage
function loadPhotos() {
  const saved = localStorage.getItem('photoGallery');
  if (saved) {
    photos = JSON.parse(saved);
    renderPhotos();
  }
}

// Save updated data
function savePhotos() {
  localStorage.setItem('photoGallery', JSON.stringify(photos));
}

// Get average rating for each photo
function getAverageRating(photo) {
  if (!photo.comments || photo.comments.length === 0) return 0;
  const total = photo.comments.reduce((sum, c) => sum + parseInt(c.rating), 0);
  return total / photo.comments.length;
}

// Render admin gallery with delete options
function renderPhotos() {
  adminGallery.innerHTML = '';
  photos.forEach((photo, photoIndex) => {
    const card = document.createElement('div');
    card.className = 'photo-card';

    const img = document.createElement('img');
    img.src = photo.imageUrl;
    card.appendChild(img);

    // Delete photo button
    const deletePhotoBtn = document.createElement('button');
    deletePhotoBtn.className = 'delete-btn';
    deletePhotoBtn.textContent = '🗑️ Delete Photo';
    deletePhotoBtn.onclick = () => {
      if (confirm("Are you sure you want to delete this photo and all its comments?")) {
        photos.splice(photoIndex, 1);
        savePhotos();
        renderPhotos();
      }
    };
    card.appendChild(deletePhotoBtn);

    // Display average rating
    const avgRating = getAverageRating(photo);
    const ratingEl = document.createElement('p');
    ratingEl.style.margin = '10px 0 0 0';
    ratingEl.innerHTML = `<strong>Average Rating:</strong> ${avgRating ? avgRating.toFixed(1) : 'N/A'}/5`;
    card.appendChild(ratingEl);

    // Show all comments
    if (photo.comments && photo.comments.length > 0) {
      const commentList = document.createElement('div');
      commentList.style.marginTop = '10px';

      photo.comments.forEach((comment, commentIndex) => {
        const commentDiv = document.createElement('div');
        commentDiv.style.background = '#333';
        commentDiv.style.padding = '10px';
        commentDiv.style.borderRadius = '6px';
        commentDiv.style.marginBottom = '10px';

        commentDiv.innerHTML = `
          <p><strong>Rating:</strong> ${comment.rating}/5</p>
          ${comment.text ? `<p>${comment.text}</p>` : ''}
          ${comment.audio ? `<audio controls src="${comment.audio}"></audio>` : ''}
        `;

        // Delete individual comment
        const deleteCommentBtn = document.createElement('button');
        deleteCommentBtn.textContent = '🗑️ Delete Comment';
        deleteCommentBtn.className = 'delete-btn';
        deleteCommentBtn.style.marginTop = '5px';
        deleteCommentBtn.onclick = () => {
          if (confirm("Delete this comment?")) {
            photo.comments.splice(commentIndex, 1);
            savePhotos();
            renderPhotos();
          }
        };

        commentDiv.appendChild(deleteCommentBtn);
        commentList.appendChild(commentDiv);
      });

      card.appendChild(commentList);
    }

    adminGallery.appendChild(card);
  });
}

