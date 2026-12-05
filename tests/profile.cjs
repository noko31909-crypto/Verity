const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');
const root = path.resolve(__dirname, '../dist');
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

async function test() {
  const dom = new JSDOM(fs.readFileSync(path.join(root,'profile/index.html'),'utf8'), {
    runScripts:'outside-only', url:'https://noxel.test/profile/', pretendToBeVisual:true,
  });
  const w = dom.window, d = w.document;
  try {
    w.matchMedia = () => ({matches:true});
    const query = selector => d.querySelector(selector);
    const load = name => new vm.Script(fs.readFileSync(path.join(root, name+'.js'),'utf8')).runInContext(dom.getInternalVMContext());
    const submit = el => el.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
    w.localStorage.setItem('noxel-onboarded','skipped');
    w.NoxelConfig = {supabaseUrl:'https://test.supabase.co',publishableKey:'sb_publishable_test'};
    const sdkKey = 'sb-test-auth-token';
    const first = {id:'first',email:'first@example.test',user_metadata:{}};
    const second = {id:'second',email:'second@example.test',user_metadata:{name:'Sol',noxel_avatar:'excited',noxel_bio:'Geometry'}};
    let nextUser = first, current, registered, loggedIn, updated, reset, verified, resent, unconfirmed=false, captchaCalls=0;
    function setUser(user) {
      current=user;
      if (user) w.localStorage.setItem(sdkKey,JSON.stringify({user}));
      else w.localStorage.removeItem(sdkKey);
      w.NoxelStorage.activate(user?.id);
      w.dispatchEvent(new w.Event('noxel-auth-updated'));
    }
    w.NoxelAuth = {
      getSession: async() => ({data:{session:current?{user:current}:null}}),
      signInWithPassword: async input => { loggedIn=input;if(unconfirmed)return {error:{code:"email_not_confirmed"}};setUser(nextUser);return {data:{user:nextUser}}; },
      signUp:async input => { registered=input;return {data:{session:null,user:{identities:[{}]}}}; },
      verifyOtp:async input=>{
        verified=input;
        if(input.token !== '01234567') return {error:{code:'otp_expired'}};
        setUser(nextUser);return {data:{user:current,session:{user:current}}};
      },
      resend:async input=>{resent=input;return {data:{}};},
      resetPasswordForEmail:async(...args)=>{reset=args;return {data:{}};},
      updateUser:async input=>{
        updated=input;Object.assign(current.user_metadata,input.data);setUser(current);
        return {data:{user:current}};
      },
      signOut:async()=>{setUser(null);return {};},
    };
    w.NoxelCloud={configured:true, challenge:async()=>{captchaCalls++;return 'challenge-result';},status:''};
    for(const name of ['js/learner-storage','icons','voice','routes','js/bkt','learning','tutor','math-practice','app'])load(name);
    const script=d.createElement('script');
    script.src='https://noxel.test/js/onboarding.js';script.dataset.here='world';script.dataset.world='map.html';
    Object.defineProperty(d,'currentScript',{configurable:true,get:()=>script});
    load('js/onboarding');await tick();
    query('#onboarding-css').dispatchEvent(new w.Event('load'));
    async function auth() { await w.NoxelOnboarding.open('auth'); }
    async function credentials(email) {
      query('#ob-email').value=email;query('#ob-pass').value='test-password';submit(query('.ob-form'));await tick();
    }
    await auth();
    assert.equal(query('.ob-guest').textContent,'Продолжить как гость');
    query('#ob-tab-up').click();
    assert.equal(query('.ob-guest').textContent,'Продолжить как гость');
    query('.ob-guest').click();
    assert.equal(w.NoxelOnboarding.account(),null);
    await new Promise(resolve => setTimeout(resolve, 300));
    await auth();
    const existingCode = [...d.querySelectorAll('.ob-view button')].find(b=>b.textContent==='У меня уже есть код');
    existingCode.click();assert.equal(query('#ob-code'),null);
    query('#ob-email').value=first.email;existingCode.click();
    assert.ok(query('#ob-code'));
    [...d.querySelectorAll('.ob-view button')].find(b=>b.textContent==='Назад').click();
    query('#ob-tab-up').click();await credentials('first@example.test');
    assert.equal(registered.email,'first@example.test');
    assert.equal(registered.options.captchaToken,'challenge-result');
    assert.match(query('.ob-view').textContent,/Проверь почту/);
    assert.equal(query('.ob-guest').textContent,'Продолжить как гость');
    assert.equal(query('#ob-code').autocomplete,'one-time-code');
    await auth(); // Opening the account dialog again resumes the pending challenge.
    async function sendCode(value) {
      query('#ob-code').value=value;submit(query('.ob-form'));await tick();
    }
    await sendCode('abc');
    assert.equal(verified,undefined);
    await sendCode('999999');
    assert.match(query('#ob-code-status').textContent,/устарел/);
    [...d.querySelectorAll('.ob-view button')].find(b=>b.textContent==='Отправить письмо ещё раз').click();await tick();
    assert.equal(resent.email,first.email);assert.equal(resent.type,'signup');
    await sendCode('0123 4567');
    assert.equal(verified.token,'01234567');assert.equal(verified.type,'signup');
    assert.equal(verified.email,first.email);assert.equal(w.sessionStorage.getItem('noxel-account'),null);
    setUser(null);await auth();query('#ob-tab-in').click();
    unconfirmed=true;await credentials(first.email);unconfirmed=false;
    assert.ok(query('#ob-code'),'Unconfirmed password sign-in must open the code field');
    [...d.querySelectorAll('.ob-view button')].find(b=>b.textContent==='Назад').click();
    const forgot=[...d.querySelectorAll('.ob-link')].find(b=>b.textContent.includes('Забыл'));
    forgot.click();query('#ob-email').value='first@example.test';submit(query('.ob-form'));await tick();
    assert.equal(reset[0],'first@example.test');
    assert.ok(query('#ob-code'));await sendCode('01234567');assert.equal(verified.type,'recovery');
    assert.match(query('.ob-view').textContent,/Новый пароль/);
    query('#ob-pass').value='changed-password';submit(query('.ob-form'));await tick();
    assert.equal(updated.password,'changed-password');
    setUser(null);
    await auth();query('#ob-tab-in').click();await credentials('first@example.test');
    assert.equal(loggedIn.options.captchaToken,'challenge-result');
    assert.equal(w.NoxelStorage.owner(),'first');
    assert.equal(w.NoxelStorage.key('algoquest-player-v1'),'algoquest-player-v1');
    query('.ob-skip')?.click();query('.ob-close')?.click();
    query('#profile-name').value='Luna';query('#profile-bio').value='I like fractions';
    query('[name=avatar][value=playful]').checked=true;submit(query('#profile-form'));await tick();
    assert.equal(updated.data.name,'Luna');assert.equal(updated.data.noxel_avatar,'playful');
    assert.equal(updated.data.noxel_bio,'I like fractions');
    assert.equal(query('[data-name]').textContent,'Luna');assert.equal(query('.section-hero h1').textContent,'Luna');
    assert.match(query('.avatar img').getAttribute('src'),/playful/);
    assert.equal(query('#hero-progress').textContent,'I like fractions');
    w.LearningForTest=vm.runInContext('Learning',dom.getInternalVMContext());
    w.LearningForTest.record('math','test','old example',true,0.02);
    await w.NoxelOnboarding.open('account');
    [...d.querySelectorAll('.ob-view button')].find(b=>b.textContent==='Выйти').click();await tick();
    assert.equal(w.LearningForTest.entries().length,0);
    nextUser=second;await auth();await credentials(second.email);
    assert.equal(query('.section-hero h1').textContent,'Sol');assert.match(query('.avatar img').getAttribute('src'),/excited/);
    assert.equal(w.LearningForTest.entries().length,0);
    setUser(first);
    assert.equal(query('[data-name]').textContent,'Luna');assert.equal(w.LearningForTest.entries().length,1);
    assert(captchaCalls>=4);
  } finally { w.close(); }
}
test().then(()=>console.log('Email registration, sign-in, recovery, profile editing and account isolation passed.')).catch(e=>{console.error(e);process.exitCode=1;});
