// Handle Return from Stripe Checkout
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const payment = params.get("payment");
      const sessionId = params.get("session_id");
      const plan = params.get("plan") || localStorage.getItem("pendingPlan") || localStorage.getItem("paidPlan");

      if ((payment === "success" || sessionId) && plan) {
        if (plan === "enterprise" || plan === "ultra") {
          setEnterpriseActive(true);
        } else if (plan === "pro") {
          addVipDays(30);
        } else if (plan === "starter") {
          addExtraPaidUses(100);
        }
        addVipDays(30);
        localStorage.setItem("isPremium","true");
        localStorage.setItem("paidPlan", plan);
        localStorage.setItem("plan", plan);
        localStorage.setItem("paidAt", Date.now().toString());
        localStorage.removeItem("pendingPlan");
        refreshState();
        
        showToast(`🎉 支付成功！${plan.toUpperCase()} 已自动解锁！`, "success");
        window.history.replaceState({}, document.title, window.location.pathname);
        
        if (sessionId) {
          fetch(`/api/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`).catch(()=>{});
        }
      }
    } catch (e) {}
  }, []);
