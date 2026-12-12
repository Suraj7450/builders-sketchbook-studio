const troops=Object.freeze({
 barbarian:['Barbarian','A close-range fighter with a bold silhouette that reads at village scale.','Melee','Ground','1','bronze'],
 archer:['Archer','A light ranged unit. The bow makes her role easy to read before she fires.','Ranged','Ground & air','1','rose'],
 goblin:['Goblin','A fast resource raider with a clear target preference. The sack tells you why he’s there.','Melee','Ground','1','jade'],
 wizard:['Wizard','A ranged splash attacker. The hood and fire make him distinct from other ranged units.','Ranged splash','Ground & air','4','violet'],
});
const get=id=>document.getElementById(id);
const buttons=[...document.querySelectorAll('[data-troop]')];
for (const button of buttons)button.addEventListener('click',()=>{
 const id=button.dataset.troop;
 if(!Object.hasOwn(troops,id))return;
 const [name,summary,attack,target,space,tone]=troops[id];
 get('troop-name').textContent=name;
 get('troop-summary').textContent=summary;
 get('troop-attack').textContent=attack;
 get('troop-target').textContent=target;
 get('troop-space').textContent=space;
 get('troop-stage').dataset.tone=tone;
 const image=get('troop-art');
 image.src='coc-render-home-village-troop-'+id+'.png';
 image.alt=name+' full-body render from the Supercell Fan Kit';
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
});
