// Thin wrapper over the HUD DOM elements.
export class UI {
  constructor() {
    this.objective = document.getElementById('objective-text');
    this.healthFill = document.getElementById('health-fill');
    this.gangFill = document.getElementById('gang-fill');
    this.gangWrap = document.getElementById('gang-wrap');
    this.gangLabel = document.getElementById('gang-label');
    this.toastEl = document.getElementById('toast');
    this.promptEl = document.getElementById('prompt');
    this.flashEl = document.getElementById('flash');
    this.card = document.getElementById('card');
    this.cardImg = document.getElementById('card-img');
    this.cardTitle = document.getElementById('card-title');
    this.cardBody = document.getElementById('card-body');
    this.cardBtn = document.getElementById('card-btn');
    this.loader = document.getElementById('loader');
    this.loadBar = document.getElementById('load-bar');

    this._toastTimer = null;
    this.cardBtn.addEventListener('click', () => this._cardResolve && this._cardResolve());
  }

  setObjective(html) { this.objective.innerHTML = html; }
  setHealth(p) { this.healthFill.style.width = `${Math.max(0, p) * 100}%`; }
  setGang(p) {
    this.gangFill.style.width = `${Math.max(0, p) * 100}%`;
  }
  showGang(show, label = 'COCKROACH GANG') {
    this.gangWrap.style.display = show ? 'block' : 'none';
    this.gangLabel.textContent = label;
  }

  toast(msg, ms = 2200) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), ms);
  }

  showPrompt(text) {
    this.promptEl.innerHTML = text;
    this.promptEl.classList.add('show');
  }
  hidePrompt() { this.promptEl.classList.remove('show'); }

  damageFlash() {
    this.flashEl.style.opacity = '1';
    setTimeout(() => { this.flashEl.style.opacity = '0'; }, 120);
  }

  // returns a Promise that resolves when the user clicks Continue.
  // img (optional) shows splash artwork above the text.
  showCard(title, body, btn = 'Continue', img = null) {
    if (this.cardImg) {
      if (img) {
        this.cardImg.src = img;
        this.cardImg.style.display = 'block';
      } else {
        this.cardImg.removeAttribute('src');
        this.cardImg.style.display = 'none';
      }
    }
    this.cardTitle.textContent = title;
    this.cardBody.innerHTML = body;
    this.cardBtn.textContent = btn;
    this.card.classList.add('show');
    return new Promise((res) => { this._cardResolve = res; });
  }
  hideCard() { this.card.classList.remove('show'); this._cardResolve = null; }

  setLoad(p) { this.loadBar.style.width = `${p * 100}%`; }
  hideLoader() { this.loader.classList.add('hidden'); }
}
