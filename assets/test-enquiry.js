/* Test links only. On any address that is not truviaconsultants.com an enquiry is never sent: the form behaves exactly
   as it does live (same checks, same messages), but the request stops here, in the visitor's own browser.
   On the live domain this file does nothing at all.
   To see the other endings on a test link:  ?send=fail  (the service says no)   ?send=offline  (no connection) */
(function () {
  if (/(^|\.)truviaconsultants\.com$/i.test(location.hostname)) return;
  var OFF = '/test-enquiry-not-sent', real = window.fetch;
  var mine = function (u) { return /web3forms\.com/i.test(u) || u.indexOf(OFF) > -1; };
  var how = (/[?&]send=(fail|offline)/.exec(location.search) || [])[1];
  window.fetch = function (u) {
    if (!mine(String(u && u.url || u))) return real.apply(window, arguments);
    return new Promise(function (ok, no) {
      setTimeout(function () {
        if (how === 'offline') return no(new TypeError('test: no connection'));
        ok(new Response(JSON.stringify({ success: how !== 'fail', test: true }), { headers: { 'Content-Type': 'application/json' } }));
      }, 700);
    });
  };
  var arm = function () {
    [].forEach.call(document.querySelectorAll('form[action*="web3forms"]'), function (f) {
      var k = f.querySelector('[name="access_key"]'); if (k) k.value = 'TEST-NOT-SENT';
      f.setAttribute('action', OFF);
      var p = document.createElement('p'); p.className = 'ct-test'; p.textContent = 'Test page: this enquiry is not sent to Truvia.';
      p.style.cssText = 'margin:10px 0 0;font-size:12.5px;line-height:1.5;opacity:.75;';
      f.appendChild(p);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arm); else arm();
})();
