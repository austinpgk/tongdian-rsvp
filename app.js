(function () {
  var MAX = 20;
  var state = defaultState();
  var paid = false;

  var card = document.getElementById("card");
  var stepAsk = document.getElementById("step-ask");
  var formAttend = document.getElementById("form-attend");
  var formDecline = document.getElementById("form-decline");
  var reply = document.getElementById("reply");
  var lead = document.getElementById("reply-lead");
  var sub = document.getElementById("reply-sub");
  var extra = document.getElementById("reply-extra");
  var blessing = document.getElementById("blessing");
  var payLine = document.getElementById("pay-line");
  var seatBlock = document.getElementById("seat-block");
  var seatCountRow = document.getElementById("seat-count-row");
  var parkingCountRow = document.getElementById("parking-count-row");

  function defaultState() {
    return {
      adults: 1,
      children: 0,
      seatsNeeded: "no",
      seats: 1,
      meat: 1,
      veg: 0,
      side: "",
      how: "",
      invite: "no",
      parking: "no",
      cars: 1
    };
  }

  function totalGuests() {
    return state.adults + state.children;
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function renderCounts() {
    document.getElementById("count-adults").textContent = String(state.adults);
    document.getElementById("count-children").textContent = String(state.children);
    document.getElementById("count-seats").textContent = String(state.seats);
    document.getElementById("count-meat").textContent = String(state.meat);
    document.getElementById("count-veg").textContent = String(state.veg);
    document.getElementById("count-cars").textContent = String(state.cars);

    seatBlock.hidden = state.children < 1;
    if (state.children < 1) {
      state.seatsNeeded = "no";
      setSeg("seats-needed", "no");
    }
    seatCountRow.hidden = !(state.children > 0 && state.seatsNeeded === "yes");
    parkingCountRow.hidden = state.parking !== "yes";

    setStepperDisabled("adults", state.adults <= 0 || (state.adults <= 1 && state.children <= 0), state.adults >= MAX);
    setStepperDisabled("children", state.children <= 0, state.children >= MAX);
    setStepperDisabled("seats", state.seats <= 1, state.seats >= Math.max(1, state.children));
    var guests = totalGuests();
    setStepperDisabled("meat", state.meat <= 0, state.meat >= guests);
    setStepperDisabled("veg", state.veg <= 0, state.veg >= guests);
    setStepperDisabled("cars", state.cars <= 1, state.cars >= MAX);
  }

  function setStepperDisabled(name, minusOff, plusOff) {
    var minus = document.querySelector('.step.minus[data-for="' + name + '"]');
    var plus = document.querySelector('.step.plus[data-for="' + name + '"]');
    if (minus) minus.disabled = minusOff;
    if (plus) plus.disabled = plusOff;
  }

  function setSeg(field, value) {
    document.querySelectorAll('.seg-btn[data-field="' + field + '"]').forEach(function (btn) {
      var on = btn.getAttribute("data-value") === value;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function syncMeals(changed) {
    var total = totalGuests();
    if (total < 0) total = 0;
    if (changed === "guests") {
      var veg = clamp(state.veg, 0, total);
      state.veg = veg;
      state.meat = total - veg;
      return;
    }
    if (changed === "meat") {
      state.meat = clamp(state.meat, 0, total);
      state.veg = total - state.meat;
    } else if (changed === "veg") {
      state.veg = clamp(state.veg, 0, total);
      state.meat = total - state.veg;
    }
  }

  function changeCount(name, delta) {
    if (name === "adults") {
      state.adults = clamp(state.adults + delta, 0, MAX);
      if (state.adults + state.children < 1) state.adults = 1;
      syncMeals("guests");
    } else if (name === "children") {
      state.children = clamp(state.children + delta, 0, MAX);
      if (state.adults + state.children < 1) state.children = 1;
      if (state.seats > state.children) state.seats = Math.max(1, state.children);
      if (state.seatsNeeded === "yes" && state.children > 0 && state.seats < 1) state.seats = 1;
      syncMeals("guests");
    } else if (name === "seats") {
      state.seats = clamp(state.seats + delta, 1, Math.max(1, state.children));
    } else if (name === "meat") {
      state.meat = clamp(state.meat + delta, 0, totalGuests());
      syncMeals("meat");
    } else if (name === "veg") {
      state.veg = clamp(state.veg + delta, 0, totalGuests());
      syncMeals("veg");
    } else if (name === "cars") {
      state.cars = clamp(state.cars + delta, 1, MAX);
    }
    renderCounts();
  }

  function show(panel) {
    stepAsk.hidden = panel !== "ask";
    formAttend.hidden = panel !== "attend";
    formDecline.hidden = panel !== "decline";
    reply.hidden = panel !== "reply";
    card.classList.toggle("is-survey", panel === "attend" || panel === "decline");
    if (panel === "attend") {
      formAttend.querySelector(".intro").focus();
    } else if (panel === "decline") {
      blessing.focus();
    } else if (panel === "reply") {
      reply.focus();
    } else {
      document.getElementById("btn-attend").focus();
    }
  }

  function resetAll() {
    state = defaultState();
    paid = false;
    blessing.value = "";
    payLine.hidden = true;
    document.querySelectorAll(".pay").forEach(function (btn) {
      btn.classList.remove("is-on");
    });
    document.querySelectorAll(".chip").forEach(function (btn) {
      btn.classList.remove("is-on");
      btn.setAttribute("aria-checked", "false");
    });
    var sideHint = document.getElementById("side-hint");
    if (sideHint) sideHint.hidden = true;
    setSeg("seats-needed", "no");
    setSeg("invite", "no");
    setSeg("parking", "no");
    lead.textContent = "";
    sub.textContent = "";
    extra.textContent = "";
    renderCounts();
  }

  document.getElementById("btn-attend").addEventListener("click", function () {
    show("attend");
  });
  document.getElementById("btn-decline").addEventListener("click", function () {
    show("decline");
  });

  formAttend.addEventListener("click", function (e) {
    var step = e.target.closest(".step");
    if (step && formAttend.contains(step)) {
      changeCount(step.getAttribute("data-for"), parseInt(step.getAttribute("data-delta"), 10));
      return;
    }
    var seg = e.target.closest(".seg-btn");
    if (seg) {
      var field = seg.getAttribute("data-field");
      var value = seg.getAttribute("data-value");
      if (field === "seats-needed") {
        state.seatsNeeded = value;
        if (value === "yes" && state.seats < 1) state.seats = Math.max(1, state.children);
        setSeg(field, value);
        renderCounts();
      } else if (field === "invite") {
        state.invite = value;
        setSeg(field, value);
      } else if (field === "parking") {
        state.parking = value;
        if (value === "yes" && state.cars < 1) state.cars = 1;
        setSeg(field, value);
        renderCounts();
      }
      return;
    }
    var chip = e.target.closest(".chip");
    if (chip) {
      var field = chip.getAttribute("data-field");
      var value = chip.getAttribute("data-value");
      var group = chip.closest(".chips");
      if (field === "how" && state.how === value) {
        state.how = "";
        group.querySelectorAll(".chip").forEach(function (btn) {
          btn.classList.remove("is-on");
          btn.setAttribute("aria-checked", "false");
        });
        return;
      }
      if (field === "side") {
        state.side = value;
        document.getElementById("side-hint").hidden = true;
      } else if (field === "how") {
        state.how = value;
      }
      group.querySelectorAll(".chip").forEach(function (btn) {
        var on = btn === chip;
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-checked", on ? "true" : "false");
      });
    }
  });

  formAttend.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!state.side) {
      var hint = document.getElementById("side-hint");
      hint.hidden = false;
      var first = formAttend.querySelector('.chip[data-field="side"]');
      if (first) first.focus();
      return;
    }
    lead.textContent = "謝謝你。";
    sub.textContent = "位子和餐，我們都會準備好。到時候見。";
    extra.textContent = "";
    show("reply");
  });

  formDecline.addEventListener("click", function (e) {
    var pay = e.target.closest(".pay");
    if (!pay) return;
    e.preventDefault();
    paid = true;
    document.querySelectorAll(".pay").forEach(function (btn) {
      btn.classList.toggle("is-on", btn === pay);
    });
    payLine.hidden = false;
  });

  formDecline.addEventListener("submit", function (e) {
    e.preventDefault();
    lead.textContent = "謝謝你的祝福。";
    sub.textContent = "我們收到了。";
    extra.textContent = paid ? "心意收到了，祝福會替你送到。" : "";
    show("reply");
  });

  formAttend.querySelector(".back").addEventListener("click", function () {
    show("ask");
  });
  formDecline.querySelector(".back").addEventListener("click", function () {
    show("ask");
  });
  document.getElementById("again").addEventListener("click", function () {
    resetAll();
    show("ask");
  });

  renderCounts();
})();
