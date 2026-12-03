(() => {
  const grid = document.getElementById('menuGrid');
  const cards = [...grid.querySelectorAll('.food-card')];
  const filters = [...document.querySelectorAll('.filter-chip')];
  const search = document.getElementById('menuSearch');
  const emptyState = document.getElementById('emptyState');
  const cartItems = document.getElementById('cartItems');
  const cartCount = document.getElementById('cartCount');
  const cartTotal = document.getElementById('cartTotal');
  const toast = document.getElementById('toast');
  const orderForm = document.getElementById('orderForm');
  const formMessage = document.getElementById('formMessage');
  const submitButton = orderForm.querySelector('[type="submit"]');
  const menuToggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mainNav');
  const cart = new Map();
  let activeFilter = 'all';
  let toastTimer;

  const formatPrice = value => `${new Intl.NumberFormat('fa-IR').format(value)} تومان`;
  const toEnglishDigits = value => value
    .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  // یکسان‌سازی حروف فارسی/عربی و فاصله‌ها برای جست‌وجوی دقیق‌تر
  const normalizeText = value => String(value || '')
    .toLocaleLowerCase('fa')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[\u200c\s]+/g, ' ')
    .trim();
  const showToast = message => {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  };

  function filterMenu() {
    const term = normalizeText(search.value);
    let visible = 0;
    cards.forEach(card => {
      const matchesCategory = activeFilter === 'all' || card.dataset.category === activeFilter;
      const matchesSearch = !term || normalizeText(`${card.dataset.name} ${card.textContent}`).includes(term);
      card.hidden = !(matchesCategory && matchesSearch);
      if (!card.hidden) visible++;
    });
    emptyState.hidden = visible !== 0;
  }

  filters.forEach(button => button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    filters.forEach(item => {
      const selected = item === button;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    filterMenu();
  }));
  search.addEventListener('input', filterMenu);

  function renderCart() {
    const entries = [...cart.values()];
    const count = entries.reduce((sum, item) => sum + item.quantity, 0);
    const total = entries.reduce((sum, item) => sum + item.price * item.quantity, 0);
    cartCount.textContent = new Intl.NumberFormat('fa-IR').format(count);
    cartTotal.textContent = formatPrice(total);
    submitButton.disabled = count === 0;
    if (!entries.length) {
      cartItems.innerHTML = '<div class="cart-empty"><span>🛍️</span><strong>سبدت هنوز خالیه!</strong><small>از منو چندتا مزه‌ی خوشمزه انتخاب کن.</small></div>';
      return;
    }
    cartItems.innerHTML = entries.map(item => `
      <div class="cart-line" data-id="${item.id}">
        <div><strong>${item.name}</strong><small>${formatPrice(item.price)} برای هر عدد</small></div>
        <div class="quantity" aria-label="تعداد ${item.name}">
          <button type="button" data-action="increase" aria-label="افزایش تعداد ${item.name}">+</button>
          <span>${new Intl.NumberFormat('fa-IR').format(item.quantity)}</span>
          <button type="button" data-action="decrease" aria-label="کاهش تعداد ${item.name}">−</button>
        </div>
        <span class="line-price">${formatPrice(item.price * item.quantity)}</span>
      </div>`).join('');
  }

  grid.addEventListener('click', event => {
    const button = event.target.closest('[data-add]');
    if (!button) return;
    const card = button.closest('.food-card');
    const id = card.dataset.name;
    const existing = cart.get(id);
    if (existing) existing.quantity++;
    else cart.set(id, { id, name: id, price: Number(card.dataset.price), quantity: 1 });
    renderCart();
    showToast(`${id} به سبد اضافه شد`);
  });

  cartItems.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const line = button.closest('[data-id]');
    const item = cart.get(line.dataset.id);
    if (!item) return;
    if (button.dataset.action === 'increase') item.quantity++;
    else item.quantity--;
    if (item.quantity <= 0) cart.delete(item.id);
    renderCart();
  });

  document.getElementById('clearCart').addEventListener('click', () => {
    cart.clear();
    renderCart();
    formMessage.textContent = '';
  });

  orderForm.addEventListener('submit', event => {
    event.preventDefault();
    formMessage.textContent = '';
    if (cart.size === 0) {
      formMessage.textContent = 'اول از منو غذات رو به سبد اضافه کن.';
      return;
    }
    const formData = new FormData(orderForm);
    const phone = toEnglishDigits(String(formData.get('phone') || '')).replace(/[\s()\-]/g, '');
    if (!/^\+?\d{10,15}$/.test(phone)) {
      orderForm.elements.phone.setCustomValidity('شماره موبایل را با ۱۰ تا ۱۵ رقم وارد کنید.');
      orderForm.elements.phone.reportValidity();
      orderForm.elements.phone.setCustomValidity('');
      return;
    }
    const lines = [...cart.values()].map(item => `${item.name} × ${item.quantity}`).join('، ');
    const total = [...cart.values()].reduce((sum, item) => sum + item.price * item.quantity, 0);
    const orderNumber = `MZ-${Date.now().toString().slice(-6)}`;
    formMessage.textContent = `درخواست نمایشی ${orderNumber} ثبت شد. اقلام: ${lines}. مبلغ: ${formatPrice(total)}. این اطلاعات به سرور یا رستوران ارسال نشده است.`;
    formMessage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  menuToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'بستن منو' : 'باز کردن منو');
  });
  const closeMobileMenu = () => {
    nav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'باز کردن منو');
  };
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMobileMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      closeMobileMenu();
      menuToggle.focus();
    }
  });

  // اگر اندازه صفحه از موبایل به دسکتاپ تغییر کرد، وضعیت منوی موبایل پاک شود.
  window.addEventListener('resize', () => {
    if (window.innerWidth > 700) closeMobileMenu();
  });

  renderCart();
})();
