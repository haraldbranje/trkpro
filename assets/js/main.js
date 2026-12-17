/**
 * TRK PRO — Global Utilities & Interactive Controls
 * Vanilla JS (ES6+) · Zero dependencies · Multi-language (ES, EN, FR, PT)
 */
(function () {
  'use strict';

  var WHATSAPP_NUMBER = '56966362642';
  var docLang = (document.documentElement.getAttribute('lang') || 'es').slice(0, 2).toLowerCase();

  var UI_I18N = {
    es: {
      formError: 'Por favor completa tu nombre, un correo electrónico válido y describe tu proyecto (mínimo 10 caracteres).',
      formSuccessPrefix: 'Solicitud preparada para ',
      formSuccessMid: '. Puedes enviarla directo por WhatsApp para atención inmediata: ',
      formWhatsappCta: 'Abrir chat en WhatsApp',
      waHello: 'Hola TRK PRO, soy ',
      waInterest: '. Me interesa: ',
      waDetails: '. Detalles: '
    },
    en: {
      formError: 'Please enter your name, a valid email address, and describe your project (at least 10 characters).',
      formSuccessPrefix: 'Request ready for ',
      formSuccessMid: '. Send it directly via WhatsApp for priority studio attention: ',
      formWhatsappCta: 'Open WhatsApp chat',
      waHello: 'Hello TRK PRO, I am ',
      waInterest: '. I am interested in: ',
      waDetails: '. Details: '
    },
    fr: {
      formError: 'Veuillez indiquer votre nom, une adresse e-mail valide et décrire votre projet (10 caractères minimum).',
      formSuccessPrefix: 'Demande prête pour ',
      formSuccessMid: '. Envoyez-la directement sur WhatsApp pour une réponse prioritaire : ',
      formWhatsappCta: 'Ouvrir le chat WhatsApp',
      waHello: 'Bonjour TRK PRO, je suis ',
      waInterest: '. Je suis intéressé(e) par : ',
      waDetails: '. Détails : '
    },
    pt: {
      formError: 'Por favor, preencha seu nome, um e-mail válido e descreva seu projeto (mínimo de 10 caracteres).',
      formSuccessPrefix: 'Solicitação pronta para ',
      formSuccessMid: '. Envie diretamente pelo WhatsApp para atendimento prioritário: ',
      formWhatsappCta: 'Abrir conversa no WhatsApp',
      waHello: 'Olá TRK PRO, sou ',
      waInterest: '. Tenho interesse em: ',
      waDetails: '. Detalhes: '
    }
  };

  var t = UI_I18N[docLang] || UI_I18N.es;

  /* 1. Dynamic copyright year */
  var yearEls = document.querySelectorAll('[data-year]');
  var currentYear = String(new Date().getFullYear());
  yearEls.forEach(function (el) {
    el.textContent = currentYear;
  });

  /* 2. Language <select> Navigation */
  var langSelects = document.querySelectorAll('[data-lang-select]');
  langSelects.forEach(function (sel) {
    sel.addEventListener('change', function () {
      if (sel.value) {
        window.location.href = sel.value;
      }
    });
  });

  /* 3. Mobile Navigation Drawer */
  var navToggle = document.querySelector('[data-nav-toggle]');
  var mobileDrawer = document.querySelector('[data-mobile-drawer]');

  if (navToggle && mobileDrawer) {
    var closeMenu = function () {
      navToggle.setAttribute('aria-expanded', 'false');
      mobileDrawer.classList.remove('is-open');
      mobileDrawer.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('nav-open');
    };

    var openMenu = function () {
      navToggle.setAttribute('aria-expanded', 'true');
      mobileDrawer.classList.add('is-open');
      mobileDrawer.setAttribute('aria-hidden', 'false');
      document.body.classList.add('nav-open');
    };

    navToggle.addEventListener('click', function () {
      var expanded = navToggle.getAttribute('aria-expanded') === 'true';
      if (expanded) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && mobileDrawer.classList.contains('is-open')) {
        closeMenu();
        navToggle.focus();
      }
    });

    mobileDrawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });
  }

  /* 4. Journal Category Filter */
  var journalFilterTabs = document.querySelectorAll('[data-journal-filter]');
  var journalCards = document.querySelectorAll('[data-journal-category]');

  if (journalFilterTabs.length && journalCards.length) {
    journalFilterTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var selected = tab.getAttribute('data-journal-filter');

        journalFilterTabs.forEach(function (btn) {
          btn.classList.remove('is-active');
          btn.setAttribute('aria-pressed', 'false');
        });
        tab.classList.add('is-active');
        tab.setAttribute('aria-pressed', 'true');

        journalCards.forEach(function (card) {
          var cardCat = card.getAttribute('data-journal-category');
          if (selected === 'all' || cardCat === selected) {
            card.style.display = '';
          } else {
            card.style.display = 'none';
          }
        });
      });
    });
  }

  /* 5. FAQ Accordion */
  var faqTriggers = document.querySelectorAll('[data-faq-trigger]');
  faqTriggers.forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      var item = trigger.closest('.faq-item');
      if (!item) return;
      var isOpen = item.classList.contains('is-open');

      item.classList.toggle('is-open', !isOpen);
      trigger.setAttribute('aria-expanded', String(!isOpen));

      var icon = trigger.querySelector('[data-faq-icon]');
      if (icon) {
        icon.textContent = !isOpen ? '−' : '+';
      }
    });
  });

  /* 6. Contact Form Validation & WhatsApp Handoff */
  var contactForm = document.querySelector('[data-contact-form]');
  if (contactForm) {
    var statusBox = contactForm.querySelector('[data-form-status]');

    contactForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var nameInput = contactForm.querySelector('#contact-name');
      var emailInput = contactForm.querySelector('#contact-email');
      var serviceInput = contactForm.querySelector('#contact-service');
      var messageInput = contactForm.querySelector('#contact-message');

      var nameVal = nameInput ? nameInput.value.trim() : '';
      var emailVal = emailInput ? emailInput.value.trim() : '';
      var serviceVal = serviceInput ? serviceInput.value : '';
      var messageVal = messageInput ? messageInput.value.trim() : '';

      var emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal);

      if (!nameVal || !emailValid || messageVal.length < 10) {
        if (statusBox) {
          statusBox.className = 'form-status is-visible is-error';
          statusBox.textContent = t.formError;
        }
        return;
      }

      if (statusBox) {
        statusBox.className = 'form-status is-visible is-success';
        statusBox.innerHTML = '';

        var textNode = document.createTextNode(
          t.formSuccessPrefix + nameVal + ' (' + serviceVal + ')' + t.formSuccessMid
        );
        var waLink = document.createElement('a');
        var encodedText = encodeURIComponent(
          t.waHello + nameVal + ' (' + emailVal + ')' + t.waInterest + serviceVal + t.waDetails + messageVal
        );
        waLink.href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodedText;
        waLink.target = '_blank';
        waLink.rel = 'noopener noreferrer';
        waLink.className = 'text-link';
        waLink.style.textDecoration = 'underline';
        waLink.textContent = t.formWhatsappCta;

        statusBox.appendChild(textNode);
        statusBox.appendChild(waLink);
      }

      contactForm.reset();
    });
  }
})();
