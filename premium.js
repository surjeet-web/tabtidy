// Premium JavaScript for TabTidy extension
// This file handles the functionality of the premium upgrade page

document.addEventListener('DOMContentLoaded', () => {
  // Get DOM elements
  const closeBtn = document.getElementById('closeBtn');
  const currentPlanBtn = document.getElementById('currentPlanBtn');
  const upgradeBtn = document.getElementById('upgradeBtn');
  const annualUpgradeBtn = document.getElementById('annualUpgradeBtn');
  const ctaUpgradeBtn = document.getElementById('ctaUpgradeBtn');
  const toast = document.getElementById('toast');
  const paymentModal = document.getElementById('paymentModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const cancelPaymentBtn = document.getElementById('cancelPaymentBtn');
  const completePaymentBtn = document.getElementById('completePaymentBtn');
  const emailInput = document.getElementById('emailInput');
  const cardNumberInput = document.getElementById('cardNumberInput');
  const expiryInput = document.getElementById('expiryInput');
  const cvvInput = document.getElementById('cvvInput');
  
  // Payment method elements
  const paymentMethods = document.querySelectorAll('.payment-method');
  const cardForm = document.getElementById('cardForm');
  const paypalForm = document.getElementById('paypalForm');
  const gpayForm = document.getElementById('gpayForm');
  
  // FAQ elements
  const faqItems = document.querySelectorAll('.faq-item');
  
  // State variables
  let isPremium = false;
  let selectedPlan = 'monthly'; // 'monthly' or 'annual'
  let selectedPaymentMethod = 'card'; // 'card', 'paypal', or 'gpay'

  // Initialize premium page
  initPremiumPage();

  // Set up event listeners
  closeBtn.addEventListener('click', () => window.close());
  upgradeBtn.addEventListener('click', () => openPaymentModal('monthly'));
  annualUpgradeBtn.addEventListener('click', () => openPaymentModal('annual'));
  ctaUpgradeBtn.addEventListener('click', () => openPaymentModal('monthly'));
  modalCloseBtn.addEventListener('click', closePaymentModal);
  cancelPaymentBtn.addEventListener('click', closePaymentModal);
  completePaymentBtn.addEventListener('click', processPayment);
  
  // Payment method selection
  paymentMethods.forEach(method => {
    method.addEventListener('click', () => {
      // Remove active class from all methods
      paymentMethods.forEach(m => m.classList.remove('active'));
      
      // Add active class to clicked method
      method.classList.add('active');
      
      // Update selected payment method
      selectedPaymentMethod = method.dataset.method;
      
      // Show appropriate form
      cardForm.style.display = selectedPaymentMethod === 'card' ? 'block' : 'none';
      paypalForm.style.display = selectedPaymentMethod === 'paypal' ? 'block' : 'none';
      gpayForm.style.display = selectedPaymentMethod === 'gpay' ? 'block' : 'none';
    });
  });
  
  // FAQ accordion
  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    question.addEventListener('click', () => {
      // Toggle active class
      item.classList.toggle('active');
    });
  });
  
  // Format card number input
  cardNumberInput.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\s/g, '');
    let formattedValue = value.replace(/(.{4})/g, '$1 ').trim();
    if (formattedValue.length > 19) {
      formattedValue = formattedValue.substr(0, 19);
    }
    e.target.value = formattedValue;
  });
  
  // Format expiry input
  expiryInput.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length >= 2) {
      value = value.substr(0, 2) + '/' + value.substr(2, 2);
    }
    e.target.value = value;
  });
  
  // Format CVV input
  cvvInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').substr(0, 3);
  });

  // Function to initialize premium page
  function initPremiumPage() {
    // Check if user is already premium
    chrome.storage.local.get('settings', (result) => {
      isPremium = result.settings?.isPremium || false;
      
      // Update UI based on premium status
      if (isPremium) {
        currentPlanBtn.textContent = 'Current Plan';
        upgradeBtn.textContent = 'Manage Subscription';
        annualUpgradeBtn.textContent = 'Manage Subscription';
        ctaUpgradeBtn.style.display = 'none';
        
        // Disable upgrade buttons
        upgradeBtn.disabled = true;
        annualUpgradeBtn.disabled = true;
      } else {
        currentPlanBtn.textContent = 'Current Plan';
        upgradeBtn.textContent = 'Upgrade Now';
        annualUpgradeBtn.textContent = 'Upgrade Now';
        ctaUpgradeBtn.style.display = 'inline-flex';
        
        // Enable upgrade buttons
        upgradeBtn.disabled = false;
        annualUpgradeBtn.disabled = false;
      }
    });
  }

  // Function to open payment modal
  function openPaymentModal(plan) {
    selectedPlan = plan;
    paymentModal.classList.add('active');
    
    // Reset form
    emailInput.value = '';
    cardNumberInput.value = '';
    expiryInput.value = '';
    cvvInput.value = '';
    
    // Reset payment method to card
    paymentMethods.forEach(m => m.classList.remove('active'));
    paymentMethods[0].classList.add('active');
    selectedPaymentMethod = 'card';
    cardForm.style.display = 'block';
    paypalForm.style.display = 'none';
    gpayForm.style.display = 'none';
  }

  // Function to close payment modal
  function closePaymentModal() {
    paymentModal.classList.remove('active');
  }

  // Function to process payment
  function processPayment() {
    // Validate form
    if (!emailInput.value || !emailInput.value.includes('@')) {
      showToast('Please enter a valid email address');
      return;
    }
    
    if (selectedPaymentMethod === 'card') {
      if (!cardNumberInput.value || cardNumberInput.value.replace(/\s/g, '').length < 13) {
        showToast('Please enter a valid card number');
        return;
      }
      
      if (!expiryInput.value || !expiryInput.value.includes('/')) {
        showToast('Please enter a valid expiry date');
        return;
      }
      
      if (!cvvInput.value || cvvInput.value.length < 3) {
        showToast('Please enter a valid CVV');
        return;
      }
    }
    
    // Show processing message
    completePaymentBtn.disabled = true;
    completePaymentBtn.textContent = 'Processing...';
    
    // Simulate payment processing
    setTimeout(() => {
      // In a real implementation, this would call a payment API
      simulatePaymentSuccess();
    }, 2000);
  }

  // Function to simulate payment success
  function simulatePaymentSuccess() {
    // Update user to premium
    chrome.storage.local.get('settings', (result) => {
      const settings = result.settings || {};
      settings.isPremium = true;
      settings.premiumPlan = selectedPlan;
      settings.premiumSince = Date.now();
      
      chrome.storage.local.set({ settings: settings }, () => {
        // Close modal
        closePaymentModal();
        
        // Show success message
        showToast('Payment successful! Welcome to TabTidy Premium!');
        
        // Update UI
        isPremium = true;
        currentPlanBtn.textContent = 'Current Plan';
        upgradeBtn.textContent = 'Manage Subscription';
        annualUpgradeBtn.textContent = 'Manage Subscription';
        ctaUpgradeBtn.style.display = 'none';
        
        // Disable upgrade buttons
        upgradeBtn.disabled = true;
        annualUpgradeBtn.disabled = true;
        
        // Reset payment button
        completePaymentBtn.disabled = false;
        completePaymentBtn.textContent = 'Complete Payment';
        
        // Send message to background script
        chrome.runtime.sendMessage({ 
          action: 'updateSettings', 
          settings: settings 
        }, (response) => {
          if (response && response.success) {
            console.log('Premium status updated in background script');
          }
        });
      });
    });
  }

  // Function to show toast notification
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    
    // Hide toast after 3 seconds
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }
});