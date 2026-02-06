// ==UserScript==
// @name         AvistaZ Approved System
// @namespace    avistaz-approved
// @version      06-02-2026
// @match        https://avistaz.to/*
// @grant        GM_setValue
// @grant        GM_getValue
// @connect      *
// ==/UserScript==

(function () {
'use strict';

// CONFIG

const API_URL = "https://justin-bibliographic-induced-eagles.trycloudflare.com/approved";
const API_KEY = "orangaringireng";

// STORAGE

function getApproved(){
    return GM_getValue("approvedCount", 0);
}

function setApproved(val){
    GM_setValue("approvedCount", val);
}

// SYNC FROM VPS

async function syncApproved(){

    try{

        const res = await fetch(API_URL,{
            method:"GET",
            headers:{
                'Content-Type':'application/json',
                'x-api-key':API_KEY
            }
        });

        if(!res.ok) throw new Error("Server error");

        const data = await res.json();

        setApproved(data.approved);

        console.log("🔥 Synced from VPS:", data.approved);

    }catch(err){

        console.log("⚠️ VPS unreachable → fallback local:", getApproved());

    }

}

// SEND UPDATE TO VPS

async function pushApproved(count){

    try{

        const res = await fetch(API_URL,{
            method:"POST",
            headers:{
                'Content-Type':'application/json',
                'x-api-key':API_KEY
            },
            body: JSON.stringify({approved:count})
        });

        if(!res.ok) throw new Error("POST gagal");

        return true;

    }catch(err){

        console.log("⚠️ Gagal push ke VPS.");
        return false;

    }

}

// UI INJECTION

function injectProfile(){

    const stats = document.querySelectorAll('li');

    let hrItem = null;

    stats.forEach(li=>{
        if(li.textContent.includes('Hit & Run')){
            hrItem = li;
        }
    });

    if(!hrItem) return;
    if(document.getElementById('approved-stat')) return;

    const approved = document.createElement('li');
    approved.id = 'approved-stat';
    approved.style.marginLeft = '8px';

    approved.innerHTML = `
        <span style="display:flex;align-items:center;gap:4px;">
            <img width="14"
            src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/Yes_Check_Circle.svg/16px-Yes_Check_Circle.svg.png">

            Approved: <strong id="approved-count">${getApproved()}</strong>
        </span>
    `;

    hrItem.after(approved);
}

function injectStaffBar(){

    const staffBar = document.querySelector('.staff-bar ul');

    if(!staffBar) return;
    if(document.getElementById('approved-staff')) return;

    const approved = document.createElement('li');
    approved.id = "approved-staff";

    approved.innerHTML = `
        <i class="fa fa-check-circle" style="color:#2ecc71;"></i>
        <span class="badge-user">
            Approved <strong id="approved-count-staff">${getApproved()}</strong>
        </span>
    `;

    staffBar.prepend(approved);
}

// LIVE UI UPDATE

function refreshUI(){

    const profile = document.getElementById("approved-count");
    const staff = document.getElementById("approved-count-staff");

    if(profile) profile.textContent = getApproved();
    if(staff) staff.textContent = getApproved();
}

// VERIFY CLICK AUTO COUNT

document.addEventListener('click', async function(e){

    const confirmBtn = e.target.closest('button.confirm');
    if(!confirmBtn) return;

    const title = document.querySelector('.sweet-alert h2');
    if(!title || !title.textContent.includes("Verify")) return;

    let count = getApproved();
    const newCount = count + 1;

    // PUSH KE SERVER DULU
    const success = await pushApproved(newCount);

    if(success){

        setApproved(newCount);
        refreshUI();

        showToast("✔ Approved: "+newCount);

    }else{

        showToast("⚠️ VPS unreachable — not counted");

    }

});

// toast

function showToast(text){

    const toast = document.createElement("div");

    toast.innerText = text;

    Object.assign(toast.style,{
        position:"fixed",
        bottom:"20px",
        right:"-300px",
        background:"#2ecc71",
        color:"white",
        padding:"10px 14px",
        borderRadius:"8px",
        fontWeight:"600",
        zIndex:"9999",
        transition:"all .4s ease"
    });

    document.body.appendChild(toast);

    setTimeout(()=> toast.style.right="20px",50);
    setTimeout(()=> toast.style.right="-300px",2200);
    setTimeout(()=> toast.remove(),2600);
}


// INIT ANTI RACE CONDITION

(async function init(){

    await syncApproved();

    // tracker suka dynamic → retry dikit
    setTimeout(injectProfile,1200);
    setTimeout(injectStaffBar,1200);

    setTimeout(injectProfile,2500);
    setTimeout(injectStaffBar,2500);

})();
})();
