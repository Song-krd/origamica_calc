(function(){
  function precisionFor(step) {
    const value = String(step || '1');
    if (value.toLowerCase().includes('e-')) return parseInt(value.split('e-')[1], 10) || 0;
    const parts = value.split('.');
    return parts[1] ? parts[1].length : 0;
  }
  function getStep(input) {
    const raw = input.getAttribute('step');
    if (!raw || raw === 'any') return 1;
    const step = Number(raw);
    return Number.isFinite(step) && step > 0 ? step : 1;
  }
  function clamp(input, value) {
    const min = input.getAttribute('min');
    const max = input.getAttribute('max');
    let next = value;
    if (min !== null && min !== '') {
      const minNum = Number(min);
      if (Number.isFinite(minNum)) next = Math.max(next, minNum);
    }
    if (max !== null && max !== '') {
      const maxNum = Number(max);
      if (Number.isFinite(maxNum)) next = Math.min(next, maxNum);
    }
    return next;
  }
  function updateDisabled(wrapper, input) {
    const minus = wrapper.querySelector('.v2-number-stepper-btn.minus');
    const plus = wrapper.querySelector('.v2-number-stepper-btn.plus');
    const current = Number(input.value);
    const minAttr = input.getAttribute('min');
    const maxAttr = input.getAttribute('max');
    const min = minAttr !== null && minAttr !== '' ? Number(minAttr) : null;
    const max = maxAttr !== null && maxAttr !== '' ? Number(maxAttr) : null;
    minus.disabled = input.disabled || input.readOnly || (min !== null && Number.isFinite(current) && current <= min);
    plus.disabled = input.disabled || input.readOnly || (max !== null && Number.isFinite(current) && current >= max);
  }
  function dispatchInputEvents(input) {
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function changeBy(input, direction) {
    const step = getStep(input);
    const precision = precisionFor(step);
    let current = Number(input.value);
    if (!Number.isFinite(current)) {
      const min = Number(input.getAttribute('min'));
      current = Number.isFinite(min) ? min : 0;
    }
    const next = clamp(input, Number((current + direction * step).toFixed(precision)));
    input.value = String(next);
    dispatchInputEvents(input);
    updateDisabled(input.closest('.v2-number-stepper'), input);
    input.focus({ preventScroll: true });
  }
  function enhanceInput(input) {
    if (!input || input.dataset.stepperEnhanced === '1') return;
    if (input.type !== 'number' || input.closest('#view-config')) return;
    if (input.classList.contains('v2-stepper-ignore')) return;
    if (input.closest('.v2-number-stepper')) {
      input.dataset.stepperEnhanced = '1';
      return;
    }
    const wrapper = document.createElement('div');
    wrapper.className = 'v2-number-stepper';
    const minus = document.createElement('button');
    minus.type = 'button';
    minus.className = 'v2-number-stepper-btn minus';
    minus.setAttribute('aria-label', 'Уменьшить значение');
    minus.textContent = '−';
    const plus = document.createElement('button');
    plus.type = 'button';
    plus.className = 'v2-number-stepper-btn plus';
    plus.setAttribute('aria-label', 'Увеличить значение');
    plus.textContent = '+';
    input.parentNode.insertBefore(wrapper, input);
    wrapper.append(minus, input, plus);
    input.dataset.stepperEnhanced = '1';
    minus.addEventListener('click', function(){ changeBy(input, -1); });
    plus.addEventListener('click', function(){ changeBy(input, 1); });
    input.addEventListener('input', function(){ updateDisabled(wrapper, input); });
    input.addEventListener('change', function(){ updateDisabled(wrapper, input); });
    // The sheet module enables quantity inputs after a service is checked.
    // Attribute updates do not emit input/change events on the number input.
    new MutationObserver(function(){ updateDisabled(wrapper, input); }).observe(input, {
      attributes: true,
      attributeFilter: ['disabled', 'readonly', 'min', 'max', 'step']
    });
    updateDisabled(wrapper, input);
  }
  function enhanceAll(root) {
    (root || document).querySelectorAll('input[type="number"]').forEach(enhanceInput);
  }
  document.addEventListener('DOMContentLoaded', function(){
    enhanceAll(document);
    const observer = new MutationObserver(function(mutations){
      for (const mutation of mutations) {
        mutation.addedNodes.forEach(function(node){
          if (!(node instanceof HTMLElement)) return;
          if (node.matches && node.matches('input[type="number"]')) enhanceInput(node);
          enhanceAll(node);
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();
