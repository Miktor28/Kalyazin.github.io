// Находит один элемент. root позволяет искать внутри конкретного блока.
const $ = (selector, root = document) => root.querySelector(selector);
// Находит все подходящие элементы и возвращает их массивом.
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
// Проверяет, включено ли в системе уменьшение анимации.
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Объединяет частые вызовы: callback выполнится не чаще одного раза за кадр.
function onFrame(callback) {
  let pending = false;
  return () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; callback(); });
  };
}

// Закрывает мобильное меню и обновляет состояние его кнопки.
function closeMenu() {
  $(".nav").classList.remove("open");
  const button = $(".menu-toggle");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-label", "Открыть меню");
}

// Настраивает закрытие окна кнопками и кликом снаружи; возвращает функцию открытия.
function setupDialog(dialog, close = () => dialog.close()) {
  $$('[data-close]', dialog).forEach(button => button.addEventListener("click", close));
  dialog.addEventListener("close", () => document.documentElement.classList.remove("modal-open"));
  let pressedOutside = false;
  // Определяет, находится ли точка нажатия за границами окна.
  const outside = event => {
    const rect = dialog.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  };
  dialog.addEventListener("pointerdown", event => { pressedOutside = outside(event); });
  dialog.addEventListener("click", event => {
    if (pressedOutside && outside(event)) close();
    pressedOutside = false;
  });
  // Открывает окно, блокирует прокрутку страницы и сбрасывает прокрутку окна.
  return () => {
    document.documentElement.classList.add("modal-open");
    dialog.showModal();
    dialog.scrollTop = 0;
  };
}

// Запускает все части сайта после загрузки HTML.
document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initStory();
  const details = initDetails();
  initShop(details);
  initContacts();
});

// Включает мобильное меню и появление блоков с классом reveal при прокрутке.
function initNavigation() {
  // Мобильное меню
  const menuButton = $(".menu-toggle");
  const navigation = $(".nav");

  if (menuButton && navigation) {
    const desktopLayout = window.matchMedia("(min-width: 68.751rem)");
    desktopLayout.addEventListener("change", closeMenu);
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && navigation.classList.contains("open")) {
        closeMenu();
        menuButton.focus();
      }
    });
    menuButton.addEventListener("click", () => {
      const isOpen = navigation.classList.toggle("open");

      menuButton.setAttribute("aria-expanded", String(isOpen));
      menuButton.setAttribute(
        "aria-label",
        isOpen ? "Закрыть меню" : "Открыть меню"
      );
    });

  }

  const elements = $$(".reveal");

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    elements.forEach(element => observer.observe(element));
  } else {
    elements.forEach(element => element.classList.add("visible"));
  }
}

// Настраивает смену четырёх экранов при прокрутке и переходы по ссылкам меню.
function initStory() {
  const story = $(".story-scroll");
  const stage = $(".story-stage");
  if (!story || !stage) return;

  const header = $(".header");
  const hero = $(".hero", story);
  const about = $(".about", story);
  const places = $(".places", story);
  const shopScene = $(".shop", story);
  const heroContent = $(".hero-content", hero);
  const illustration = $(".hero-illustration", hero);
  const originalPhoto = $(".hero-photo", hero);
  const targetPhoto = $(".about-photo img", about);
  const aboutContent = $(".about-content", about);
  const desktop = window.matchMedia("(min-width: 56.251rem)");
  const movingPhoto = originalPhoto.cloneNode(true);
  movingPhoto.className = "story-moving-photo";
  movingPhoto.setAttribute("aria-hidden", "true");
  movingPhoto.hidden = true;
  stage.append(movingPhoto);
  movingPhoto.inert = true;
  const scenes = [hero, about, places, shopScene];
  const caption = $("figcaption", movingPhoto);
  let geometry = null;
  // Ограничивает прогресс анимации диапазоном от 0 до 1.
  const clamp = value => Math.max(0, Math.min(1, value));
  // Делает начало и завершение перехода плавными.
  const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
  // Находит промежуточное значение между a и b по прогрессу t.
  const mix = (a, b, t) => a + (b - a) * t;

  // Возвращает обычную прокрутку и убирает стили анимированной сцены.
  function reset() {
    story.classList.remove("is-animated");
    movingPhoto.hidden = true;
    geometry = null;
    [hero, about, places, shopScene, heroContent, illustration, aboutContent].forEach(element => {
      element.style.removeProperty("opacity");
      element.style.removeProperty("transform");
    });
    scenes.forEach(element => {
      element.inert = false;
      element.removeAttribute("aria-hidden");
    });
  }

  // По текущей прокрутке меняет прозрачность экранов, положение и размер фотографии.
  function render() {
    if (!geometry) return;
    const { start, travel, from, to, padding, captionHeight } = geometry;
    const phaseTravel = travel / 3;
    const offset = window.scrollY - start;
    const progress = ease((offset / phaseTravel - .08) / .78);
    const next = ease(((offset - phaseTravel) / phaseTravel - .12) / .76);
    const shopProgress = ease(((offset - phaseTravel * 2) / phaseTravel - .12) / .76);
    const fadeOut = 1 - ease(progress / .6);
    const fadeIn = ease((progress - .38) / .62);
    heroContent.style.opacity = fadeOut;
    heroContent.style.transform = `translateY(${-45 * progress}px)`;
    illustration.style.opacity = fadeOut;
    illustration.style.transform = `translateX(${55 * progress}px)`;
    about.style.opacity = ease(progress / .65);
    aboutContent.style.opacity = fadeIn;
    aboutContent.style.transform = `translateY(${35 * (1 - fadeIn)}px)`;
    places.style.opacity = next;
    places.style.transform = `translateY(${45 * (1 - next)}px)`;
    movingPhoto.style.opacity = 1 - next;
    shopScene.style.opacity = shopProgress;
    shopScene.style.transform = `translateY(${45 * (1 - shopProgress)}px)`;
    const activeScene = shopProgress >= .55 ? shopScene : next >= .55 ? places : progress >= .55 ? about : hero;
    scenes.forEach(scene => {
      scene.inert = scene !== activeScene;
      scene.setAttribute("aria-hidden", String(scene !== activeScene));
    });
    movingPhoto.style.left = `${mix(from.x, to.x, progress)}px`;
    movingPhoto.style.top = `${mix(from.y, to.y, progress)}px`;
    movingPhoto.style.width = `${mix(from.width, to.width, progress)}px`;
    movingPhoto.style.height = `${mix(from.height, to.height, progress)}px`;
    movingPhoto.style.padding = `${padding * (1 - progress)}px`;
    movingPhoto.style.transform = `rotate(${-7 * (1 - progress)}deg)`;
    caption.style.opacity = 1 - ease(progress * 3);
    caption.style.height = `${captionHeight * (1 - progress)}px`;
    caption.style.paddingTop = `${padding * (1 - progress)}px`;
  }

  // Планирует перерисовку перехода на ближайший кадр.
  const scheduleRender = onFrame(render);

  // Измеряет окно и элементы; включает переходы, только если содержимое помещается.
  function measure() {
    reset();
    if (motion.matches || !desktop.matches) return;
    const headerHeight = header.getBoundingClientRect().height;
    const height = window.innerHeight - headerHeight;
    const travel = height * 4.35;
    story.style.setProperty("--header-height", `${headerHeight}px`);
    story.style.setProperty("--stage-height", `${height}px`);
    story.style.setProperty("--story-travel", `${travel}px`);
    story.classList.add("is-animated");
    const stageRect = stage.getBoundingClientRect();
    const fits = [heroContent, aboutContent].every(element => {
      const rect = element.getBoundingClientRect();
      return rect.height + 64 <= height;
    });
    const galleryFits = [...$$(".destination", places)].every(card =>
      $(".destination-content", card).scrollHeight <= card.clientHeight + 1
    );
    const placesFit = places.scrollHeight <= height + 1;
    if (!fits || !galleryFits || !placesFit) { reset(); return; }
    originalPhoto.style.transform = "none";
    const fromRect = originalPhoto.getBoundingClientRect();
    originalPhoto.style.removeProperty("transform");
    const toRect = targetPhoto.getBoundingClientRect();
    // Переводит координаты элемента в координаты внутри общей сцены.
    const relative = rect => ({ x: rect.left - stageRect.left, y: rect.top - stageRect.top, width: rect.width, height: rect.height });
    geometry = {
      start: story.getBoundingClientRect().top + window.scrollY - headerHeight,
      travel,
      from: relative(fromRect),
      to: relative(toRect),
      padding: parseFloat(getComputedStyle(originalPhoto).paddingLeft),
      captionHeight: $("figcaption", originalPhoto).getBoundingClientRect().height
    };
    movingPhoto.hidden = false;
    render();
  }

  // Планирует пересчёт размеров после изменения окна, загрузки шрифтов или картинок.
  const scheduleMeasure = onFrame(measure);

  // Прокручивает страницу к нужному этапу: о городе, достопримечательности или магазин.
  function scrollToScene(hash, behavior) {
    if (!geometry) return;
    const phase = { "#about": 1, "#places": 2, "#shop": 3 }[hash];
    const position = geometry.travel / 3 * phase;
    window.scrollTo({ top: geometry.start + position, behavior });
  }

  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    const hash = link?.getAttribute("href");
    if (!["#top", "#about", "#places", "#shop"].includes(hash)) return;
    closeMenu();
    const contacts = $("#contacts");
    if (contacts.matches(":popover-open")) contacts.hidePopover();
    if (hash !== "#top" && !geometry) return;
    event.preventDefault();
    if (location.hash !== hash) history.pushState(null, "", hash);
    const behavior = motion.matches ? "instant" : "smooth";
    if (hash === "#top") window.scrollTo({ top: 0, left: 0, behavior });
    else scrollToScene(hash, behavior);
  });
  window.addEventListener("hashchange", () => {
    if (location.hash === "#top") window.scrollTo({ top: 0, behavior: "instant" });
    else if (["#about", "#places", "#shop"].includes(location.hash)) scrollToScene(location.hash, "auto");
  });
  window.addEventListener("scroll", scheduleRender, { passive: true });
  window.addEventListener("resize", scheduleMeasure);
  window.addEventListener("load", () => {
    measure();
    if (["#about", "#places", "#shop"].includes(location.hash)) scrollToScene(location.hash, "auto");
  }, { once: true });
  motion.addEventListener("change", scheduleMeasure);
  desktop.addEventListener("change", scheduleMeasure);
  document.fonts?.ready.then(scheduleMeasure);
  [illustration, targetPhoto, $("img", originalPhoto)].forEach(image => {
    if (!image.complete) image.addEventListener("load", scheduleMeasure, { once: true });
  });
  measure();
}

// Создаёт управление общим окном фотографий и товаров; возвращает его API.
function initDetails() {
  const dialog = $("#detail-viewer");
  const image = $("img", dialog);
  const controls = $(".detail-product-controls", dialog);
  const back = $(".detail-back", dialog);
  let sourceImage = null;
  let animation = null;
  let closing = false;

  // Рассчитывает положение и равномерный масштаб окна относительно исходного фото.
  const transformFrom = source => {
    const target = dialog.getBoundingClientRect();
    const scale = Math.min(source.width / target.width, source.height / target.height);
    const x = source.left + (source.width - target.width * scale) / 2 - target.left;
    const y = source.top + (source.height - target.height * scale) / 2 - target.top;
    return `translate(${x}px, ${y}px) scale(${scale})`;
  };
  // Закрывает окно: для фото сворачивает его к карточке, для товара — сразу скрывает.
  const close = () => {
    if (!dialog.open || closing) return;
    closing = true;
    const { transform, opacity } = getComputedStyle(dialog);
    animation?.cancel();
    if (!sourceImage || motion.matches) {
      dialog.close();
      return;
    }
    animation = dialog.animate([
      { transform, opacity },
      { transform: transformFrom(sourceImage.getBoundingClientRect()), opacity: 0 }
    ], { duration: 450, easing: "cubic-bezier(.4, 0, .6, 1)", fill: "forwards" });
    animation.finished.then(() => dialog.close()).catch(() => {});
  };
  // Открывает подготовленное окно через общий обработчик модальных окон.
  const show = setupDialog(dialog, close);
  // Меняет изображение и его текстовое описание, например при выборе варианта товара.
  const setImage = (src, alt) => { image.src = src; image.alt = alt; };
  // Заполняет окно данными, переключает режим фото/товара и запускает нужную анимацию.
  function open(data) {
    const photo = data.mode === "photo";
    sourceImage = photo ? data.source : null;
    const source = sourceImage?.getBoundingClientRect();
    dialog.classList.toggle("is-photo", photo);
    controls.hidden = photo;
    back.hidden = !photo;
    $("#detail-title", dialog).textContent = data.title;
    $("#detail-description", dialog).textContent = data.description;
    $(".detail-category", dialog).textContent = data.category;
    setImage(data.image, data.alt);
    show();
    if (source && !motion.matches) {
      animation = dialog.animate([
        { transform: transformFrom(source), opacity: .4 },
        { transform: "translate(0, 0) scale(1)", opacity: 1 }
      ], { duration: 700, easing: "cubic-bezier(.22, 1, .36, 1)" });
    }
  }
  dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });
  dialog.addEventListener("close", () => {
    animation?.cancel();
    animation = null;
    sourceImage = null;
    closing = false;
  });
  $$(".destination-open").forEach(button => button.addEventListener("click", () => {
    const card = button.closest(".destination");
    const source = $("img", card);
    open({
      mode: "photo", source,
      image: source.currentSrc || source.src,
      alt: source.alt,
      title: $("h3", card).innerText.replace(/\s+/g, " "),
      description: $("p", card).textContent,
      category: $(".destination-category", card).textContent
    });
  }));
  return { dialog, open, setImage };
}


// Создаёт карточки товаров, фильтры, выбор вариантов и корзину с сохранением.
function initShop(details) {
  const shop = $("#shop");
  if (!shop) return;
  const PRICE = 500;
  const products = {
    "bag-waves": { tagline: "Память над водой", name: "Шоппер «Память над водой»", description: "Белый шоппер с силуэтом колокольни и волнами — маленькое напоминание о городе для повседневных прогулок.", variants: [["Колокольня и волны", "bag-1"]] },
    "bag-letter": { tagline: "Город в одной букве", name: "Шоппер «Буква К»", description: "Фирменный голубой шоппер с белой буквой К, в которой узнаётся колокольня Калязина.", variants: [["Голубой с буквой К", "bag-2"]] },
    "bag-pattern": { tagline: "Ритм Волги", name: "Шоппер «Круги на воде»", description: "Белый шоппер с круговым узором и названием города. Графика, вдохновлённая ритмом воды.", variants: [["Круговой узор", "bag-3"]] },
    magnet: { tagline: "Маленькое напоминание", name: "Магнит «Колокольня»", description: "Знакомый силуэт Калязина в небольшом сувенире. На фотографии показаны лицевая и оборотная стороны.", variants: [["Колокольня", 4]] },
    keyring: { tagline: "Знакомый силуэт", name: "Брелок «Силуэт города»", description: "Миниатюрная колокольня с выразительными архитектурными деталями в светлом металле.", variants: [["Светлый металл", 8]] },
    stamps: { tagline: "Истории в иллюстрациях", name: "Коллекция марок", description: "Акварельные образы города в форме марок. Рассмотрите всю серию или выберите любимый сюжет.", variants: [["Вся серия", 5], ["Колокольня", 3], ["Троицкий Макарьев монастырь", 2], ["Памятник Макарию Калязинскому", 6], ["Памятник Скопину-Шуйскому", 7], ["Храм Вознесения Господня", 10]] }
  };
  // Форматирует сумму в рублях: например, 1500 → «1 500 ₽».
  const money = value => `${value.toLocaleString("ru-RU")} ₽`;
  // Собирает путь к изображению выбранного варианта товара.
  const imagePath = variant => `images/Shop/web/item-${variant[1]}.webp`;
  const productDialog = details.dialog;
  const cartDialog = $(".shop-cart-dialog");
  const selector = $("#shop-variant");
  const status = $(".shop-status", shop);
  let selected = "bag-waves";
  let cart = [];
  const CART_KEY = "kalyazin-shop-cart-v2";
  try {
    const stored = JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
    if (Array.isArray(stored)) cart = stored.filter(item => item && products[item.id] && Number.isInteger(item.variant) && products[item.id].variants[item.variant] && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 99);
  } catch { /* The cart also works when browser storage is unavailable. */ }

  // Сохраняет корзину в браузере и обновляет счётчик товаров в шапке магазина.
  function persist() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {}
    $(".shop-cart-count", shop).textContent = cart.reduce((total, item) => total + item.quantity, 0);
  }
  // Открывает отдельное окно корзины.
  const openCart = setupDialog(cartDialog);
  // Добавляет товар или увеличивает количество уже добавленного варианта, максимум до 99.
  function add(id, variant = 0) {
    const existing = cart.find(item => item.id === id && item.variant === variant);
    if (existing && existing.quantity >= 99) return;
    if (existing) existing.quantity += 1;
    else cart.push({ id, variant, quantity: 1 });
    persist();
    status.textContent = `${products[id].name} — добавлено в корзину`;
  }
  // Показывает фото выбранного варианта товара и очищает сообщение о добавлении.
  function updateProductImage() {
    const variant = products[selected].variants[Number(selector.value)];
    details.setImage(imagePath(variant), `${products[selected].name}: ${variant[0]}`);
    $(".shop-product-status", productDialog).textContent = "";
  }
  const template = $("#shop-card-template");
  for (const [id, product] of Object.entries(products)) {
    const card = template.content.firstElementChild.cloneNode(true);
    card.dataset.product = id;
    card.dataset.category = id.startsWith("bag-") ? "bags" : id === "stamps" ? "art" : "souvenirs";
    const image = $("img", card);
    image.src = imagePath(product.variants[0]);
    image.alt = product.name;
    $("h3", card).textContent = product.name;
    $(".shop-category", card).textContent = product.tagline;
    $(".shop-product-open", card).setAttribute("aria-label", product.name);
    $(".shop-quick-add", card).setAttribute("aria-describedby", `product-${id}`);
    $("h3", card).id = `product-${id}`;
    $(".shop-grid", shop).append(card);
  }
  $$(".shop-card", shop).forEach(card => {
    $(".shop-price", card).textContent = money(PRICE);
    $(".shop-product-open", card).addEventListener("click", () => {
      selected = card.dataset.product;
      const product = products[selected];
      $(".shop-product-price", productDialog).textContent = money(PRICE);
      selector.replaceChildren(...product.variants.map((variant, index) => new Option(variant[0], index)));
      selector.disabled = product.variants.length === 1;
      $(".shop-product-status", productDialog).textContent = "";
      details.open({
        mode: "product", title: product.name, description: product.description,
        category: $(".detail-category", productDialog).dataset.productLabel,
        image: imagePath(product.variants[0]), alt: `${product.name}: ${product.variants[0][0]}`
      });
    });
    $(".shop-quick-add", card).addEventListener("click", () => add(card.dataset.product));
  });
  selector.addEventListener("change", updateProductImage);
  $(".shop-product-add", productDialog).addEventListener("click", () => {
    add(selected, Number(selector.value));
    $(".shop-product-status", productDialog).textContent = "Добавлено в корзину";
  });
  $$("[data-shop-filter]", shop).forEach(button => {
    button.addEventListener("click", () => {
      $$("[data-shop-filter]", shop).forEach(filter => {
        filter.classList.toggle("is-active", filter === button);
        filter.setAttribute("aria-pressed", String(filter === button));
      });
      $$(".shop-card", shop).forEach(card => {
        card.hidden = button.dataset.shopFilter !== "all" && card.dataset.category !== button.dataset.shopFilter;
      });
      $(".shop-grid", shop).scrollTo({ left: 0, behavior: "instant" });
      shop.dispatchEvent(new Event("shop:filter"));
    });
  });
  // Заново выводит содержимое корзины, кнопки количества, удаление и итоговую сумму.
  function renderCart() {
    const list = $(".shop-cart-items", cartDialog);
    list.replaceChildren();
    if (!cart.length) {
      const message = document.createElement("p");
      message.textContent = "Здесь будут ваши маленькие воспоминания о Калязине. Выберите что-нибудь в коллекции.";
      list.append(message);
    }
    cart.forEach((item, index) => {
      const product = products[item.id];
      const variant = product.variants[item.variant];
      const row = document.createElement("div");
      row.className = "shop-cart-row";
      row.innerHTML = `<img src="${imagePath(variant)}" alt="${product.name.replaceAll('"', '&quot;')}"><div><h3>${product.name}</h3><p>${variant[0]}</p><div class="shop-cart-controls"><button type="button" data-action="minus" aria-label="Уменьшить количество">−</button><span>${item.quantity}</span><button type="button" data-action="plus" aria-label="Увеличить количество">+</button><button type="button" class="shop-cart-remove" data-action="remove">Удалить</button><strong>${money(item.quantity * PRICE)}</strong></div></div>`;
      $$("[data-action]", row).forEach(button => {
        button.addEventListener("click", () => {
          const action = button.dataset.action;
          if (action === "remove" || (action === "minus" && item.quantity === 1)) cart.splice(index, 1);
          else item.quantity = Math.max(1, Math.min(99, item.quantity + (action === "plus" ? 1 : -1)));
          persist();
          renderCart();
          const rows = $$(".shop-cart-row", cartDialog);
          const next = rows[Math.min(index, rows.length - 1)];
          (next?.querySelector(`[data-action="${action}"]`) || $(".shop-cart-continue", cartDialog)).focus();
        });
      });
      list.append(row);
    });
    $(".shop-cart-total strong", cartDialog).textContent = money(cart.reduce((total, item) => total + item.quantity * PRICE, 0));
  }
  $(".shop-cart-button", shop).addEventListener("click", () => { renderCart(); openCart(); });
  persist();
}

// Привязывает выпадающие контакты к шапке и синхронизирует состояние кнопки.
function initContacts() {
  const panel = $("#contacts");
  const trigger = $(".contacts-toggle");
  const header = $(".header");
  if (!panel || !trigger || !header) return;
  // Размещает верх панели сразу под нижним краем шапки.
  const position = () => panel.style.setProperty("--contacts-top", `${Math.max(0, header.getBoundingClientRect().bottom)}px`);
  panel.addEventListener("beforetoggle", event => {
    if (event.newState === "open") position();
  });
  panel.addEventListener("toggle", event => {
    trigger.setAttribute("aria-expanded", String(event.newState === "open"));
    if (event.newState === "open") {
      closeMenu();
    }
  });
  $$("a", panel).forEach(link => link.addEventListener("click", () => panel.hidePopover()));
  window.addEventListener("resize", position);
  window.addEventListener("scroll", position, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(position).observe(header);
}
