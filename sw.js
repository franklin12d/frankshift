// FrankShift service worker: push notifications, and (since 1.92.0) a saved copy of the app so it opens at once.
// The saved copy is checked against version.json every time the app opens, so staff still get each new version.
// The phone plays its own notification sound; FrankShift's in-app tones play while the app is open.
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(refreshShell().catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// The app saves the language the person picked, so alerts come in that language.
async function lang(){
  try { const r = await (await caches.open('fs-pref')).match('fs-lang'); const v = r ? (await r.text()).trim() : ''; if (v === 'es' || v === 'en' || v === 'pt' || v === 'ht') return v; } catch {}
  const nl = (self.navigator && self.navigator.language) || '';
  return /^es\b/i.test(nl) ? 'es' : /^pt\b/i.test(nl) ? 'pt' : /^ht\b/i.test(nl) ? 'ht' : 'en';
}
// 2.25.0: Portuguese and Haitian Creole. The server sends alerts in English and Spanish; for these two the phone
// translates the known parts of the English text here (titles, order summaries, times). Names, notes and messages stay as written.
const SUM_PL = {"bath mats": "bath mat", "blankets": "blanket", "cribs": "crib", "cups": "cup", "duvets": "duvet", "hair dryers": "hair dryer", "hangers": "hanger", "irons": "iron and board", "new keys": "new key", "pillows": "pillow", "rollaway beds": "rollaway bed", "sets of sheets": "set of sheets", "towels": "towel", "washcloths": "washcloth"};
const SUMXS = [{item: {"towel": ["toalha", "toalhas", 1], "bath mat": ["tapete de banheiro", "tapetes de banheiro", 0], "blanket": ["cobertor", "cobertores", 0], "crib": ["berço", "berços", 0], "cup": ["copo", "copos", 0], "duvet": ["edredom", "edredons", 0], "hair dryer": ["secador de cabelo", "secadores de cabelo", 0], "hanger": ["cabide", "cabides", 0], "iron and board": ["ferro e tábua", "ferros e tábuas", 0], "new key": ["chave nova", "chaves novas", 1], "pillow": ["travesseiro", "travesseiros", 0], "rollaway bed": ["cama extra", "camas extras", 1], "set of sheets": ["jogo de lençóis", "jogos de lençóis", 0], "washcloth": ["toalhinha", "toalhinhas", 1], "early check-in": ["check-in antecipado", "check-ins antecipados", 0], "late checkout": ["late checkout", "late checkouts", 0], "lost item": ["objeto perdido", "objetos perdidos", 0], "noise complaint": ["reclamação de barulho", "reclamações de barulho", 1], "room cleaning": ["limpeza do quarto", "limpezas do quarto", 1], "room move": ["troca de quarto", "trocas de quarto", 1], "wake-up call": ["chamada para despertar", "chamadas para despertar", 1]},
  whole: {"a TV problem": "um problema na TV", "a door or lock problem": "um problema na porta ou fechadura", "a fridge or microwave problem": "um problema na geladeira ou micro-ondas", "a leak": "um vazamento", "a lights problem": "um problema nas luzes", "a shower or tub problem": "um problema no chuveiro ou banheira", "a sink or drain problem": "um problema na pia ou ralo", "a smoke detector problem": "um problema no detector de fumaça", "a toilet problem": "um problema no vaso sanitário", "a window or curtain problem": "um problema na janela ou cortina", "an A/C problem": "um problema no A/C", "an outlet problem": "um problema na tomada", "no hot water": "sem água quente", "pests": "pragas", "coffee": "café", "toilet paper": "papel higiênico", "toiletries": "artigos de higiene", "Wi-Fi help": "ajuda com o Wi-Fi", "parking help": "ajuda com o estacionamento", "trash pickup": "recolher o lixo", "cleaning": "limpeza", "room cleaning": "limpeza do quarto", "a check": "uma verificação", "a pickup": "recolher"},
  place: {"in the lobby": "no lobby", "in the public restrooms": "nos banheiros públicos", "in the breakfast area": "na área do café da manhã", "in the parking lot": "no estacionamento", "at the pool": "na piscina"},
  a: ['um ', 'uma '], extra: ' extras', pickup: 'recolher ', and: ' e ', needs: ' precisa de ', reports: ' informa ', room: ' no qto. '},
 {item: {"towel": ["sèvyèt", "sèvyèt"], "bath mat": ["tapi twalèt", "tapi twalèt"], "blanket": ["kouvèti", "kouvèti"], "crib": ["bèso", "bèso"], "cup": ["gode", "gode"], "duvet": ["kouvèti epè", "kouvèti epè"], "hair dryer": ["seche cheve", "seche cheve"], "hanger": ["sèso", "sèso"], "iron and board": ["fè ak planch", "fè ak planch"], "new key": ["kle nèf", "kle nèf"], "pillow": ["zòrye", "zòrye"], "rollaway bed": ["kabann anplis", "kabann anplis"], "set of sheets": ["jwèt dra", "jwèt dra"], "washcloth": ["ti sèvyèt", "ti sèvyèt"], "early check-in": ["check-in bonè", "check-in bonè"], "late checkout": ["late checkout", "late checkout"], "lost item": ["bagay pèdi", "bagay pèdi"], "noise complaint": ["plent pou bri", "plent pou bri"], "room cleaning": ["netwayaj chanm", "netwayaj chanm"], "room move": ["chanjman chanm", "chanjman chanm"], "wake-up call": ["apèl pou reveye", "apèl pou reveye"]},
  whole: {"a TV problem": "yon pwoblèm TV", "a door or lock problem": "yon pwoblèm pòt oswa seri", "a fridge or microwave problem": "yon pwoblèm frijidè oswa mikwo-onn", "a leak": "yon fwit dlo", "a lights problem": "yon pwoblèm limyè", "a shower or tub problem": "yon pwoblèm douch oswa basen", "a sink or drain problem": "yon pwoblèm lavabo oswa drenaj", "a smoke detector problem": "yon pwoblèm detektè lafimen", "a toilet problem": "yon pwoblèm twalèt", "a window or curtain problem": "yon pwoblèm fenèt oswa rido", "an A/C problem": "yon pwoblèm A/C", "an outlet problem": "yon pwoblèm priz", "no hot water": "pa gen dlo cho", "pests": "ensèk ak rat", "coffee": "kafe", "toilet paper": "papye twalèt", "toiletries": "pwodui twalèt", "Wi-Fi help": "èd ak Wi-Fi", "parking help": "èd ak pakin", "trash pickup": "ranmase fatra", "cleaning": "netwayaj", "room cleaning": "netwayaj chanm", "a check": "yon verifikasyon", "a pickup": "ranmase"},
  place: {"in the lobby": "nan lobi a", "in the public restrooms": "nan twalèt piblik yo", "in the breakfast area": "nan zòn manje maten an", "in the parking lot": "nan pakin nan", "at the pool": "bò pisin nan"},
  a: ['yon ', 'yon '], extra: ' anplis', pickup: 'ranmase ', and: ' ak ', needs: ' bezwen ', reports: ' rapòte ', room: ' nan chanm '}];
function pushItem(ph, X){
  if (X.whole[ph]) return X.whole[ph];
  const pk = ph.match(/^(.+) pickup$/);
  if (pk) { const it = X.item[SUM_PL[pk[1]] || pk[1]]; return X.pickup + (it ? it[1] : X.whole[pk[1]] || pk[1]); }
  const m = ph.match(/^(a|an|extra|\d+) (.+)$/); if (!m) return ph;
  const it = X.item[SUM_PL[m[2]] || m[2]]; if (!it) return ph;
  if (m[1] === 'a' || m[1] === 'an') return X.a[it[2] ? 1 : 0] + it[0];
  if (m[1] === 'extra') return it[1] + X.extra;
  return m[1] + ' ' + it[1];
}
// 2.25.49: what was asked for, alone ("2 towels and a crib", "coffee in the lobby"); unknown words stay as written
function pushList(t, X){
  for (const at in X.place) if (t.endsWith(' ' + at)) { const v = pushList(t.slice(0, -at.length - 1), X); return v + ' ' + X.place[at]; }
  const items = t.split(/, | and /), tr = items.map(x => pushItem(x, X));
  if (!tr.some((x, i) => x !== items[i])) return t;
  return tr.length < 2 ? tr[0] : tr.slice(0, -1).join(', ') + X.and + tr[tr.length - 1];
}
function pushSum(k, X){
  const item = ph => pushItem(ph, X);
  for (const at in X.place) if (k.endsWith(' ' + at)) { const v = pushSum(k.slice(0, -at.length - 1), X); return v && v + ' ' + X.place[at]; }
  const m = k.match(/^(.+?) (needs|reports) (.+?)(?: (?:in|for) room (\S+))?$/); if (!m) return null;
  const items = m[3].split(/, | and /).map(item);
  const list = items.length < 2 ? items[0] : items.slice(0, -1).join(', ') + X.and + items[items.length - 1];
  return m[1] + (m[2] === 'needs' ? X.needs : X.reports) + list + (m[4] ? X.room + m[4] : '');
}
// [English, Portuguese, Haitian Creole]
const PUSH_W = [
  ['Urgent', 'Urgente', 'Ijan'], ['Urgent maintenance', 'Manutenção urgente', 'Mentnans ijan'], ['Maintenance', 'Manutenção', 'Mentnans'],
  ['New request', 'Novo pedido', 'Nouvo demann'], ['Scheduled', 'Agendado', 'Pwograme'], ['Guest waiting', 'Hóspede esperando', 'Kliyan ap tann'],
  ['On it', 'Em andamento', 'Mwen sou li'], ['Done', 'Concluído', 'Fini'], ['Closed', 'Fechado', 'Fèmen'], ['Order changed', 'Pedido alterado', 'Demann chanje'],
  ['Ready to inspect', 'Pronto para inspeção', 'Pare pou enspeksyon'], ['Supply needed', 'Falta suprimento', 'Bezwen pwodui'],
  ['Detergent', 'Detergente', 'Detèjan'], ['Bleach', 'Alvejante', 'Klowòks'], ['Softener', 'Amaciante', 'Adousisan'], ['Supply', 'Suprimento', 'Pwodui'],
  ['Received', 'Recebido', 'Resevwa'], ['Cancelled', 'Cancelado', 'Anile'], ['End of shift', 'Fim do turno', 'Fen ekip'],
  ['Morning', 'Manhã', 'Maten'], ['Afternoon', 'Tarde', 'Apremidi'], ['Night', 'Noite', 'Nwit'], ['Laundry', 'Lavanderia', 'Lesiv'],
  ['Pass-on alarm', 'Alarme de repasse', 'Alam remèt'], ['PIN reset request', 'Pedido de novo PIN', 'Demann nouvo PIN'],
  ['You work tomorrow', 'Você trabalha amanhã', 'Ou travay demen'], ['Your schedule changed', 'Seu horário mudou', 'Orè ou chanje'],
  ['Lost & Found', 'Achados e perdidos', 'Bagay pèdi'], ['FrankShift test alert', 'Alerta de teste do FrankShift', 'Alèt tès FrankShift'],
  ['If you can hear this with the app closed, alerts are working on this phone.', 'Se você ouvir isto com o app fechado, os alertas funcionam neste telefone.', 'Si ou tande sa a ak app la fèmen, alèt yo mache sou telefòn sa a.'],
  ['nobody has taken it', 'ninguém pegou ainda', 'pèsonn poko pran li'], ['Order more', 'Peça mais', 'Mande plis'], ['Off', 'Folga', 'Konje'], ['No shift', 'Sem turno', 'Pa gen ekip'],
  ['Decide: return or discard', 'Decida: devolver ou descartar', 'Deside: remèt oswa jete'], ['Return it or keep it', 'Devolver ou continuar guardando', 'Remèt li oswa kontinye kenbe li'],
  ['Sent a photo', 'Enviou uma foto', 'Voye yon foto'], ['Added a photo', 'Adicionou uma foto', 'Ajoute yon foto'], ['New note', 'Nota nova', 'Nouvo nòt'],
  ['New request', 'Novo pedido', 'Nouvo demann'],
  // 2.25.49: one-word titles, so the Android panel shows them whole, and what the second line says
  ['Request', 'Pedido', 'Demann'], ['Repair', 'Reparo', 'Reparasyon'], ['Guest', 'Hóspede', 'Kliyan'], ['Inspect', 'Inspeção', 'Enspeksyon'],
  ['Changed', 'Alterado', 'Chanje'], ['Note', 'Nota', 'Nòt'], ['Alarm', 'Alarme', 'Alam'], ['Low stock', 'Acabando', 'Ap fini'], ['Tomorrow', 'Amanhã', 'Demen'],
  ['Schedule', 'Horário', 'Orè'], ['Breakfast', 'Café da manhã', 'Manje maten'], ['PIN', 'PIN', 'PIN'], ['Test', 'Teste', 'Tès'],
  ['Your schedule changed', 'Seu horário mudou', 'Orè ou chanje'], ['nobody has it', 'ninguém pegou ainda', 'pèsonn poko pran li'],
  ['Finished', 'Terminou', 'Fini'], ['ready to unload', 'pronta para tirar', 'pare pou retire'], ["Send today's inventory", 'Envie o inventário de hoje', 'Voye envantè jodi a'],
  ['Nothing to order', 'Nada para pedir', 'Anyen pou kòmande'], ['sent back before', 'já tinha sido devolvido', 'yo te deja voye l tounen'],
  ['Plumbing', 'Encanamento', 'Plonbri'], ['Electrical', 'Elétrica', 'Elektrisite'], ['Door / lock', 'Porta / fechadura', 'Pòt / seri'],
  ['Furniture / equipment', 'Móvel / equipamento', 'Mèb / ekipman'], ['Wall, floor or ceiling', 'Parede, piso ou teto', 'Mi, atè oswa plafon'],
  ['Pest control', 'Pragas', 'Ensèk ak rat'], ['Deep cleaning', 'Limpeza profunda', 'Netwayaj fon'], ['Security', 'Segurança', 'Sekirite']];
const PUSH_D = [{}, {}]; PUSH_W.forEach(([e, p, h]) => { PUSH_D[0][e] = p; PUSH_D[1][e] = h; });
const DAYW = {Monday: ['segunda-feira', 'lendi'], Tuesday: ['terça-feira', 'madi'], Wednesday: ['quarta-feira', 'mèkredi'], Thursday: ['quinta-feira', 'jedi'], Friday: ['sexta-feira', 'vandredi'], Saturday: ['sábado', 'samdi'], Sunday: ['domingo', 'dimanch'],
  Mon: ['seg', 'len'], Tue: ['ter', 'mad'], Wed: ['qua', 'mèk'], Thu: ['qui', 'jed'], Fri: ['sex', 'van'], Sat: ['sáb', 'sam'], Sun: ['dom', 'dim'],
  Jan: ['jan', 'jan'], Feb: ['fev', 'fev'], Mar: ['mar', 'mas'], Apr: ['abr', 'avr'], May: ['mai', 'me'], Jun: ['jun', 'jen'], Jul: ['jul', 'jiy'], Aug: ['ago', 'out'], Sep: ['set', 'sept'], Oct: ['out', 'okt'], Nov: ['nov', 'nov'], Dec: ['dez', 'des']};
const pushDate = (s, i) => s.replace(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, w => DAYW[w][i]);
const DATE_RX = /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tue|Wed|Thu|Fri|Sat|Sun), (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d+$/;
// one piece of an alert ("Room 230", "waiting 12 min", "Ana needs 2 towels in room 230"); unknown pieces stay as they are
function pushSeg(s, i){
  const X = SUMXS[i], D = PUSH_D[i], t = s.trim(), P = (pt, ht) => i ? ht : pt, sum = x => pushSum(x, X) || x;
  if (!t) return s;
  if (D[t] != null) return D[t];
  let m;
  if ((m = t.match(/^Room (\S+)$/))) return P('Quarto ', 'Chanm ') + m[1];
  if ((m = t.match(/^room (\S+)$/))) return P('quarto ', 'chanm ') + m[1];
  if ((m = t.match(/^waiting (\d+) min$/))) return P(`esperando ${m[1]} min`, `ap tann ${m[1]} min`);
  if ((m = t.match(/^(\d+) days$/))) return P(`${m[1]} dias`, `${m[1]} jou`);
  if ((m = t.match(/^(.+) has it, not started$/))) return P(`${m[1]} pegou, sem começar`, `${m[1]} genyen li, li poko kòmanse`);
  if ((m = t.match(/^(.+?) (is on it|finished it|marked it not a task|changed it): (.+)$/))) {
    const v = {'is on it': ['está atendendo', 'ap okipe li'], 'finished it': ['terminou', 'fini li'], 'marked it not a task': ['marcou como não é tarefa', 'make li se pa yon travay'], 'changed it': ['alterou', 'chanje li']}[m[2]];
    return m[1] + ' ' + v[i] + ': ' + sum(m[3]);
  }
  if ((m = t.match(/^(.+?) finished it(?: in (\d+) min)?\.( It was sent back before\.)?$/)))
    return m[1] + P(' terminou', ' fini li') + (m[2] ? P(` em ${m[2]} min`, ` nan ${m[2]} min`) : '') + '.' + (m[3] ? P(' Já tinha sido devolvido antes.', ' Yo te deja voye l tounen.') : '');
  if ((m = t.match(/^(.+) \((\w+)\) asked for a new PIN\. Open Manager to reset it\.$/)))
    return m[1] + ` (${m[2]}) ` + P('pediu um PIN novo. Abra Gerente para mudá-lo.', 'mande yon nouvo PIN. Louvri Manadjè pou chanje l.');
  if ((m = t.match(/^(.+?) asked for( more|.*?)\.(?: Level (\d+)%\.)?(?: Asked (\d+) times\.)?$/)))
    return m[1] + P(' pediu', ' mande') + (m[2] === ' more' ? P(' mais', ' plis') : m[2]) + '.' + (m[3] ? P(` Nível ${m[3]}%.`, ` Nivo ${m[3]}%.`) : '') + (m[4] ? P(` Pedido ${m[4]} vezes.`, ` Mande ${m[4]} fwa.`) : '');
  if ((m = t.match(/^(.+?) (marked it received|cancelled it)\.(.*)$/)))
    return (m[1] === 'A manager' ? P('Um gerente', 'Yon manadjè') : m[1]) + (m[2] === 'cancelled it' ? P(' cancelou.', ' anile li.') : P(' marcou como recebido.', ' make li resevwa.')) + m[3];
  if ((m = t.match(/^(.+) running low$/))) return (D[m[1]] || m[1]) + P(' acabando', ' ap fini');
  if ((m = t.match(/^(Washer|Dryer) ([A-Z]) (stopped|finished)$/)))
    return (m[1] === 'Washer' ? P('Lavadora ', 'Machin lave ') : P('Secadora ', 'Machin seche ')) + m[2] + (m[3] === 'stopped' ? P(' parada', ' kanpe') : P(' terminou', ' fini'));
  if ((m = t.match(/^Ready to unload\. You started it at (.+?) \((\d+) min\)\.?$/)))
    return P(`Pronta para tirar. Você ligou às ${m[1]} (${m[2]} min).`, `Pare pou retire. Ou te mete l a ${m[1]} (${m[2]} min).`);
  if ((m = t.match(/^(.+?) stopped it at (.+?)(?:, (\d+) min before the end)?\.? You started it at (.+?) \((\d+) min\)\.?$/)))
    return (m[1] === 'Someone' ? P('Alguém', 'Yon moun') : m[1]) + P(` parou às ${m[2]}`, ` kanpe l a ${m[2]}`) + (m[3] ? P(`, faltavam ${m[3]} min`, `, te rete ${m[3]} min`) : '') + '. ' + P(`Você ligou às ${m[4]} (${m[5]} min).`, `Ou te mete l a ${m[4]} (${m[5]} min).`);
  if ((m = t.match(/^(\d+) photos?(?:: (.+))?$/))) {
    const n = +m[1], parts = (m[2] || '').split(', ').filter(Boolean).map(x => {
      let b; if ((b = x.match(/^(\d+) bags? (to wash|to dry|ready for Fundamental)$/))) return b[1] + ' ' + P(b[1] === '1' ? 'saco' : 'sacos', 'sak') + ' ' + {'to wash': P('para lavar', 'pou lave'), 'to dry': P('para secar', 'pou seche'), 'ready for Fundamental': P('pronto(s) para Fundamental', 'pare pou Fundamental')}[b[2]];
      return {'to wash': P('para lavar', 'pou lave'), 'to dry': P('para secar', 'pou seche'), 'ready for Fundamental': P('pronto para Fundamental', 'pare pou Fundamental'), rooms: P('quartos', 'chanm'), other: P('outro', 'lòt')}[x] || x; });
    return n + ' ' + P(n === 1 ? 'foto' : 'fotos', 'foto') + (parts.length ? ': ' + parts.join(', ') : '');
  }
  if ((m = t.match(/^(\d+:\d\d [AP]M) to (\d+:\d\d [AP]M)$/))) return m[1] + P(' às ', ' rive ') + m[2];
  if ((m = t.match(/^Starts at (.+)$/))) return P('Entra às ', 'Ou kòmanse a ') + m[1];
  if ((m = t.match(/^Shift: (.+)$/))) return P('Turno: ', 'Orè travay: ') + pushDate(m[1], i);
  if (DATE_RX.test(t)) return pushDate(t, i);
  if ((m = t.match(/^((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d+): (.+)$/)))
    return pushDate(m[1], i) + ': ' + m[2].split(', ').map(x => pushSeg(x, i)).join(', ');
  if ((m = t.match(/^At (.+)$/))) return P('Em ', 'Nan ') + m[1];
  if ((m = t.match(/^and (\d+) more day\(s\)$/))) return P(`e mais ${m[1]} dia(s)`, `ak ${m[1]} lòt jou`);
  if ((m = t.match(/^and (\d+) more$/))) return P(`e mais ${m[1]}`, `ak ${m[1]} lòt`);
  if ((m = t.match(/^(\d+) items to check$/))) return P(`${m[1]} itens para revisar`, `${m[1]} bagay pou verifye`);
  if ((m = t.match(/^(\d+) days on hold$/))) return P(`${m[1]} dias guardado`, `${m[1]} jou ap kenbe`);
  if ((m = t.match(/^about (\d+) days left$/))) return P(`restam uns ${m[1]} dias`, `rete anviwon ${m[1]} jou`);
  if ((m = t.match(/^(\d+) closed pails? in storage$/))) return P(`${m[1]} balde(s) fechado(s) no depósito`, `${m[1]} bokit fèmen nan depo`);
  if ((m = t.match(/^open pail at (\d+)%$/))) return P(`balde aberto em ${m[1]}%`, `bokit louvri a ${m[1]}%`);
  if ((m = t.match(/^(.+) laundry$/))) return P('Lavanderia ', 'Lesiv ') + m[1].replace(' and ', P(' e ', ' ak '));
  if (/ (needs|reports) /.test(t)) { const v = pushSum(t, X); if (v) return v; }
  // 2.25.49 second lines
  if ((m = t.match(/^(\d+) min waiting$/))) return P(`${m[1]} min esperando`, `ap tann ${m[1]} min`);
  if ((m = t.match(/^(.+): not a task$/))) return m[1] + P(': não é tarefa', ': se pa yon travay');
  if ((m = t.match(/^(.+) changed it$/))) return (m[1] === 'Someone' ? P('Alguém', 'Yon moun') : m[1]) + P(' alterou', ' chanje l');
  if ((m = t.match(/^(Check-out|Stayover) ready$/))) return m[1] + P(' pronto', ' pare');
  if ((m = t.match(/^(Washer|Dryer) ([A-Z])$/))) return (m[1] === 'Washer' ? P('Lavadora ', 'Machin lave ') : P('Secadora ', 'Machin seche ')) + m[2];
  if ((m = t.match(/^Started (.+)$/))) return P('Você ligou às ', 'Ou te mete l a ') + m[1];
  if ((m = t.match(/^Stopped by (.+) at (.+)$/))) return (m[1] === 'someone' ? P('Alguém', 'Yon moun') : m[1]) + P(' parou às ', ' kanpe l a ') + m[2];
  if ((m = t.match(/^(\d+) min left$/))) return P(`faltavam ${m[1]} min`, `te rete ${m[1]} min`);
  if ((m = t.match(/^(\d+) to order: (.+)$/))) return P(`${m[1]} para pedir: `, `${m[1]} pou kòmande: `) + m[2];
  if ((m = t.match(/^Count the (\d+) items$/))) return P(`Conte os ${m[1]} itens`, `Konte ${m[1]} atik yo`);
  if ((m = t.match(/^(.+) (liked your|commented on your|answered on the) end of shift$/)))
    return m[1] + {'liked your': P(' curtiu seu fim de turno', ' renmen fen ekip ou'), 'commented on your': P(' comentou seu fim de turno', ' fè kòmantè sou fen ekip ou'), 'answered on the': P(' respondeu no fim de turno', ' reponn sou fen ekip la')}[m[2]];
  { const v = pushList(t, X); if (v !== t) return v; }
  return s;
}
// a whole title or body: line by line, piece by piece; a quoted note and a chat message stay as written
function pushText(s, l, own){
  if (!s || (l !== 'pt' && l !== 'ht')) return s;
  const i = l === 'ht' ? 1 : 0;
  if (own) return PUSH_D[i][s] != null ? PUSH_D[i][s] : s;   // someone's own words (a chat message, a pass-on alarm)
  return String(s).split('\n').map(line => /^"/.test(line) ? line : line.split(' · ').map(x => pushSeg(x, i)).join(' · ')).join('\n');
}
// Each kind feels different in the pocket: order = two short taps, urgent = fast long buzzing, alarm = three long buzzes,
// maintenance (engineering) = three knocks and a long buzz.
const VIBE = { order: [150, 100, 150], urgent: [300, 100, 300, 100, 300, 100, 300, 100, 700], alarm: [900, 250, 900, 250, 1200],
  mention: [80, 60, 80], start: [80, 60, 160], done: [60, 50, 60, 50, 220], test: [200, 100, 200],
  // engineering: three quick knocks and a long buzz (like a hammer), twice when urgent
  // an order was edited: a light triple tap
  edit: [60, 50, 60, 50, 60],
  // laundry: a load finished or was stopped, three long buzzes like a dryer
  laundry: [500, 200, 500, 200, 500],
  // tomorrow's shift (Schedules): one soft tap and a short buzz
  sched: [120, 120, 320],
  // a room is ready for inspection on the Board: two quick taps and a medium buzz
  insp: [120, 80, 120, 80, 400],
  // Lost & Found: an item reached 10, 20, 30, 60 or 90 days on hold, two soft taps
  lost: [100, 120, 100],
  eng: [90, 70, 90, 70, 90, 220, 650], engUrgent: [90, 70, 90, 70, 90, 220, 650, 300, 90, 70, 90, 70, 90, 220, 900] };

// Each hotel's alerts come with its own colored bell; alerts with no hotel use FrankShift purple.
const ICON = { MGT: 'notify-mgt.png', FDT: 'notify-fdt.png', HWY: 'notify-hwy.png' };
// 2.25.49: an alert about a room shows the room number on a circle in the hotel's color (drawn here, no file needed),
// so the number reads at a glance on the watch and in the panel even when Android cuts the title. If the phone can't
// draw it, the alert goes out with the hotel's bell as before.
const HOTEL_COLOR = { MGT: '#DC2626', FDT: '#16A34A', HWY: '#2563EB' };
async function roomIcon(hotel, room){
  try {
    room = String(room || '').trim();
    if (!/^[A-Za-z0-9-]{1,4}$/.test(room) || typeof OffscreenCanvas === 'undefined') return null;
    const S = 192, c = new OffscreenCanvas(S, S), x = c.getContext('2d'); if (!x) return null;
    x.fillStyle = HOTEL_COLOR[hotel] || '#635BFF'; x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 ${room.length <= 3 ? 82 : 64}px Inter, Roboto, "Segoe UI", Arial, sans-serif`;
    x.fillText(room, S / 2, S / 2 + 4);
    const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let b = ''; for (let i = 0; i < u.length; i += 8192) b += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return 'data:image/png;base64,' + btoa(b);
  } catch { return null; }
}
// The app keeps the server address and the person's session here, so "I'm on it" works from the alert itself.
async function auth(){
  try { const r = await (await caches.open('fs-pref')).match('fs-auth'); return r ? JSON.parse(await r.text()) : null; } catch { return null; }
}

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'FrankShift', body: e.data && e.data.text() }; }
  const urgent = !!d.urgent || /URGENT/.test(d.title || '');
  e.waitUntil(Promise.all([lang(), roomIcon(d.hotel, d.room)]).then(([l, ri]) => {
    const es = l === 'es', own = d.kind === 'mention' || d.kind === 'alarm';
    const title = (es && d.title_es) || pushText(d.title, l) || 'FrankShift';
    const body = (es && d.body_es) || pushText(d.body, l, own) || (es ? 'Nuevo pedido' : pushText('New request', l));
    // Android shows these two buttons on alerts about an open order; iPhone shows none and a tap opens the order
    const actions = d.act === 'start' && d.oid ? [{ action: 'start', title: es ? 'Voy' : {pt: 'Estou indo', ht: 'M ap vini'}[l] || "I'm on it" }, { action: 'open', title: es ? 'Abrir' : {pt: 'Abrir', ht: 'Louvri'}[l] || 'Open' }] : [];
    const opts = {
      body,
      actions,
      tag: d.tag || undefined,
      renotify: true,
      silent: false,
      requireInteraction: urgent,
      vibrate: VIBE[d.kind === 'eng' ? (urgent ? 'engUrgent' : 'eng') : d.kind === 'alarm' ? 'alarm' : urgent ? 'urgent' : d.kind] || [200, 100, 200],
      // the hotel bell: in colour inside the alert, and as a white silhouette in the Android status bar
      // (Android draws only the shape of a badge, so a full-colour square shows up as a white box)
      icon: ICON[d.hotel] || 'notify-fs.png',
      badge: 'badge-bell.png',
      timestamp: Date.now(),
      // maintenance alerts open Engineer
      data: { url: self.registration.scope + (d.kind === 'eng' ? '#eng' : d.hash === '#team' || d.hash === '#passon' || d.hash === '#laundry' || d.hash === '#board' || d.hash === '#sched' || d.hash === '#lost' || d.hash === '#bfinv' ? d.hash : '#orders'),
        // edits, notes and status changes carry the order's number in the tag
        oid: d.oid || null, room: d.room || null, ticket: d.ticket || (/^(?:note-|s-)?([A-Z]{2,4}-\d+)$/.exec(d.tag || '') || [])[1] || null, hotel: d.hotel || null, es, l },
    };
    // the room number circle first; if this phone refuses it, the same alert with the hotel's bell
    if (!ri) return self.registration.showNotification(title, opts);
    return self.registration.showNotification(title, { ...opts, icon: ri }).catch(() => self.registration.showNotification(title, opts));
  }));
});

// "I'm on it" on the alert: take the order without opening the app, then tell whoever asked, like the button in the app does.
async function startFromAlert(d){
  const a = await auth();
  if (!a || !a.token || !a.api || !a.key) return false;
  const post = (path, body) => fetch(a.api + path, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: a.key }, body: JSON.stringify(body) });
  try {
    const r = await post('/rest/v1/rpc/sc_order_update', { p_token: a.token, p_order: d.oid, p_action: 'start', p_assignee: null });
    if (!r.ok) return false;
  } catch { return false; }
  post('/functions/v1/notify', { token: a.token, status_order: d.oid }).catch(() => {});
  const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  list.forEach(c => c.postMessage({ t: 'refresh' }));
  const X = {pt: [' · Quarto ', 'Em andamento', 'Agora é sua. Marque Concluído no FrankShift quando terminar.'], ht: [' · Chanm ', 'Mwen sou li', 'Li pou ou kounye a. Make li Fini nan FrankShift lè ou fini.']}[d.l];
  const where = d.room ? (d.es ? ' · Hab. ' : X ? X[0] : ' · Room ') + d.room : '';
  await self.registration.showNotification((d.es ? 'En proceso' : X ? X[1] : 'On it') + where, {
    body: (d.es ? 'Quedó a tu nombre. Márcala Lista en FrankShift al terminar.' : X ? X[2] : "It's yours now. Mark it Done in FrankShift when you finish.") + (d.ticket ? '\n' + d.ticket : ''),
    tag: d.ticket ? 'mine-' + d.ticket : 'mine', silent: true, renotify: false,
    icon: ICON[d.hotel] || 'notify-fs.png', badge: 'badge-bell.png', timestamp: Date.now(),
    data: { url: self.registration.scope + '#orders', oid: d.oid || null, ticket: d.ticket || null, hotel: d.hotel || null } });
  return true;
}

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  if (e.action === 'start' && e.notification.data && e.notification.data.oid) {
    // if it can't be taken from here (taken already, signed out), open the order so the person sees why
    e.waitUntil(startFromAlert(e.notification.data).then(ok => ok ? null : openAt(url, e.notification.data)));
    return;
  }
  e.waitUntil(openAt(url, e.notification.data));
});
// 2.25.39: an alert about an order opens that order. The app gets it in the message; a phone that has to open the app gets it in the
// address; and it is also written down for iPhones, which can lose both.
async function openAt(url, d){
  const hash = new URL(url).hash;
  const open = d && (d.oid || d.ticket) && (hash === '#orders' || hash === '#eng') ? { o: d.oid || null, t: d.ticket || null, h: d.hotel || null, g: hash, k: Date.now() } : null;
  if (open) {
    try { await (await caches.open('fs-pref')).put('fs-open', new Response(JSON.stringify(open))); } catch {}
    const q = new URLSearchParams(); ['o', 't', 'h', 'k'].forEach(x => { if (open[x]) q.set(x, open[x]); });
    url = self.registration.scope + '?' + q + hash;
  }
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    // the app is open: bring it up on the screen the alert is about
    for (const c of list) { if (c.url.startsWith(self.registration.scope)) { c.focus(); c.postMessage({ t: 'refresh', go: hash, open }); return; } }
    return self.clients.openWindow(url);
  });
}

/* ===== 1.92.0: open fast. The phone keeps the app's three pieces (index.html, app.css, app.js) and opens from them at once.
   Every open also asks version.json in the background; when there is a new version it downloads the whole new set, checks
   that the pieces belong together, and uses it from the next open (the app's "New version" bar still shows, and its
   Update button loads the new version straight from the network). Supabase, version.json and the other pages
   (mapa, qr, registro, firma) always go to the network, as before. The fonts are kept too, so the text shows at once. ===== */
const SHELL = 'fs-shell-';
const BASE = () => self.registration.scope;                      // https://frankshift.app/
const META = () => BASE() + '__shell';                           // marks a complete saved copy
const vnum = v => String(v).split('.').map(Number);
const vcmp = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };

// the newest complete saved copy, or null
async function shellCache(){
  const names = (await caches.keys()).filter(n => n.startsWith(SHELL)).sort((a, b) => vcmp(b.slice(SHELL.length), a.slice(SHELL.length)));
  for (const n of names) { const c = await caches.open(n); if (await c.match(META())) return { c, v: n.slice(SHELL.length) }; }
  return null;
}

// download a new saved copy when version.json (or the Update button) names a version the phone doesn't have yet
let refreshing = null;
function refreshShell(want){ if (!refreshing) refreshing = saveShell(want).catch(() => {}).finally(() => { refreshing = null; }); return refreshing; }
async function saveShell(want){
  const base = BASE();
  if (!want) { const r = await fetch(base + 'version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; want = String((await r.json()).version || ''); }
  if (!/^\d+\.\d+\.\d+$/.test(want)) return;
  const cur = await shellCache(); if (cur && cur.v === want) return;
  const idx = await fetch(base, { cache: 'no-cache' }); if (!idx.ok || idx.redirected) return;
  const html = await idx.clone().text();
  const m = html.match(/window\.FS_SHELL='([^']+)'/);
  if (!m || m[1] !== want) return;                               // the site isn't all on the new version yet: try at the next open
  const parts = [...html.matchAll(/(?:href|src)="(app\.(?:css|js)\?v=[^"]+)"/g)].map(x => new URL(x[1], base).href);
  if (parts.length !== 2) return;
  const res = await Promise.all(parts.map(u => fetch(u, { cache: 'no-cache' })));
  if (res.some(r => !r.ok)) return;
  const js = await res[parts.findIndex(u => /\/app\.js\?/.test(u))].clone().text();
  if (!js.includes("const APP_VERSION = '" + want + "'")) return; // app.js isn't the same version as index.html: don't keep it
  const c = await caches.open(SHELL + want);
  await c.put(base, idx);
  await Promise.all(parts.map((u, i) => c.put(u, res[i])));
  await c.put(META(), new Response(want));
  for (const n of await caches.keys()) if (n.startsWith(SHELL) && n !== SHELL + want) await caches.delete(n);
}

async function openApp(e, u){
  const v = u.searchParams.get('v');
  const cur = await shellCache().catch(() => null);
  if (cur && (!v || v === cur.v)) {
    const r = await cur.c.match(BASE());
    if (r) { e.waitUntil(refreshShell()); return r; }
  }
  // nothing saved yet, or the Update button asked for a version the phone doesn't have: go to the network, as before
  try { const r = await fetch(e.request); e.waitUntil(refreshShell(v)); return r; }
  catch (err) { const r = cur && await cur.c.match(BASE()); if (r) return r; throw err; }
}

async function appPart(req){
  const hit = await caches.match(req);
  return hit || fetch(req, { cache: 'no-cache' });
}

// fonts: the saved copy at once, refreshed in the background
async function keepFont(e, req){
  const c = await caches.open('fs-fonts'), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()).catch(() => {}); return r; });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url), root = new URL(BASE()).pathname;
  if (u.origin === self.location.origin) {
    if (req.mode === 'navigate' && (u.pathname === root || u.pathname === root + 'index.html')) { e.respondWith(openApp(e, u)); return; }
    if (u.pathname === root + 'app.js' || u.pathname === root + 'app.css') { e.respondWith(appPart(req)); return; }
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') e.respondWith(keepFont(e, req));
});
