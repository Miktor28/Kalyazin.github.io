// Настраивает карусель товаров: стрелки, клавиатуру и прокрутку свайпом.
document.addEventListener("DOMContentLoaded", () => {
  const shop = document.querySelector("#shop");
  const track = shop?.querySelector(".shop-grid");
  if (!track) return;
  const previous = shop.querySelector(".shop-prev");
  const next = shop.querySelector(".shop-next");
  const status = shop.querySelector(".shop-page-status");
  let movement = 0;
  // Считает видимые товары, ширину карточки с промежутком и число карточек на экране.
  function metrics() {
    const cards = [...track.querySelectorAll(".shop-card")].filter(card => !card.hidden);
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const stride = cards.length ? cards[0].getBoundingClientRect().width + gap : 1;
    const count = Math.max(1, Math.round((track.clientWidth + gap) / stride));
    const first = Math.max(0, Math.min(cards.length - 1, Math.round(track.scrollLeft / stride)));
    return { cards, stride, count, first };
  }
  // Обновляет счётчик диапазона товаров и доступность стрелок.
  function update() {
    const { cards, count, first } = metrics();
    previous.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    status.textContent = cards.length ? `${first + 1}-${Math.min(first + count, cards.length)} / ${cards.length}` : "0 / 0";
  }
  // Планирует обновление счётчика и стрелок не чаще одного раза за кадр.
  const schedule = onFrame(update);
  // Останавливает анимацию и возвращает обычное прилипание к карточкам при свайпе.
  function stopMovement() {
    cancelAnimationFrame(movement);
    movement = 0;
    track.style.removeProperty("scroll-snap-type");
  }
  // Перелистывает на группу карточек: direction = 1 — вперёд, -1 — назад.
  function move(direction) {
    stopMovement();
    const { stride, count, first } = metrics();
    const start = track.scrollLeft;
    const target = Math.max(0, Math.min(track.scrollWidth - track.clientWidth, (first + direction * count) * stride));
    if (motion.matches || Math.abs(target - start) < 1) {
      track.scrollLeft = target;
      update();
      return;
    }
    track.style.scrollSnapType = "none";
    const began = performance.now();
    // Выполняет один кадр плавного горизонтального перемещения карточек.
    function step(now) {
      const progress = Math.min(1, (now - began) / 550);
      const eased = 1 - Math.pow(1 - progress, 3);
      track.scrollLeft = start + (target - start) * eased;
      if (progress < 1) movement = requestAnimationFrame(step);
      else {
        movement = 0;
        track.style.removeProperty("scroll-snap-type");
        update();
      }
    }
    movement = requestAnimationFrame(step);
  }
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  track.addEventListener("scroll", schedule, { passive: true });
  track.addEventListener("keydown", event => {
    if (event.target !== track || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  });
  shop.addEventListener("shop:filter", () => { stopMovement(); track.scrollLeft = 0; schedule(); });
  track.addEventListener("pointerdown", stopMovement, { passive: true });
  track.addEventListener("wheel", stopMovement, { passive: true });
  window.addEventListener("resize", schedule);
  if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(track);
  update();
});
