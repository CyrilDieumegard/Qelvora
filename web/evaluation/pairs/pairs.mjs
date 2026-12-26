// A pair differs in exactly one place. These inputs and references precede the recording.
// Plain text, no emoji or combining marks. The UTF-16 and scalar offsets match.
export const pairs = [
  ['fr01', 'typo', 'Merci pour votre [messsage|message] de lundi.'],
  ['fr02', 'typo', 'La [réunnion|réunion] commence à midi.'],
  ['fr03', 'typo', 'Je joins la [facturre|facture] du mois.'],
  ['fr04', 'typo', 'Nous avons changé le [coode|code] de la porte.'],
  ['fr05', 'agreement', 'Les deux portes sont [fermé|fermées].'],
  ['fr06', 'agreement', 'Ces trois courriers [attend|attendent] une réponse.'],
  ['fr07', 'agreement', 'Nous [partez|partons] à huit heures.'],
  ['fr08', 'agreement', 'La liste des invités [restent|reste] confidentielle.'],
  ['fr09', 'context', 'Le bureau ouvre [a|à] huit heures.'],
  ['fr10', 'context', 'Les clients [on|ont] reçu le colis.'],
  ['fr11', 'context', 'Le rapport [et|est] disponible en ligne.'],
  ['fr12', 'context', 'Paul a perdu [sont|son] badge.'],
  ['en01', 'typo', 'Thanks for your [messsage|message] on Monday.'],
  ['en02', 'typo', 'Our [meetting|meeting] starts at noon.'],
  ['en03', 'typo', 'I attached the [invooice|invoice] for June.'],
  ['en04', 'typo', 'We changed the [passsword|password] yesterday.'],
  ['en05', 'agreement', 'The two doors [is|are] closed.'],
  ['en06', 'agreement', 'These three letters [needs|need] a reply.'],
  ['en07', 'agreement', 'The first train [leave|leaves] at eight.'],
  ['en08', 'agreement', 'The list of guests [remain|remains] confidential.'],
  ['en09', 'context', 'The office opens at eight [everyday|every day].'],
  ['en10', 'context', 'The clients received [there|their] package.'],
  ['en11', 'context', 'This report is shorter [then|than] the last one.'],
  ['en12', 'context', 'Please bring [you’re|your] badge.']
].map(([id,group,template])=>{
  const [,before,error,expected,after]=template.match(/^([^\[]*)\[([^|]+)\|([^\]]+)\](.*)$/u);
  const input=before+error+after,reference=before+expected+after;
  if(error===expected || input.normalize()!==input || Array.from(input).length!==input.length ||
    reference.normalize()!==reference || Array.from(reference).length!==reference.length) throw Error(id);
  return {id,group,start:before.length,error,expected,input,reference};
});

export function requests() {
  const wrong=pairs.map(({id,input})=>({id:id+'-test',input}));
  const clean=pairs.map(({id,reference})=>({id:id+'-control',input:reference}));
  return [...wrong,...clean];
}
