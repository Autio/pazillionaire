// Original characters and absurd commerce. Flavor never changes a saved economy.
export const BUSINESSES = {
 luna:{name:'Mooncheese Express',cargo:'Suspicious moon cheese',managerName:'Gouda-9000',tag:'AGED IN A VACUUM',quip:'The moon is not made of cheese. Our invoices disagree.'},
 mars:{name:'Mars Needs Toasters',cargo:'Emotional-support toasters',managerName:'Crumbot',tag:'MOSTLY HOUSETRAINED',quip:'Now with nine settings, including existential dread.'},
 ceres:{name:'Ceres Snack Cartel',cargo:'Forbidden asteroid snacks',managerName:'Big Nibbles',tag:'CRUNCH RESPONSIBLY',quip:'One bite and you will understand the embargo.'},
 psyche:{name:'Psychic & Sons',cargo:'Pre-owned predictions',managerName:'Madame RAM',tag:'WE SAW YOU COMING',quip:'Tomorrow’s regrets. Delivered yesterday.'},
 titan:{name:'Titan Gas & Giggles',cargo:'Premium bottled atmosphere',managerName:'Sir Toots',tag:'UNLEADED NONSENSE',quip:'Locally sourced. Globally blamed. Absolutely flammable.'},
};
export const BULLETINS = [
 {title:'Welcome to the unreasonable economy.',text:'I’m Merv, your shipping clerk. Three eyes. Zero qualifications. Let’s make somebody else’s problem profitable.'},
 {title:'Lunar cheese declared legally a moon.',text:'Import duties now payable in crackers. Our legal department is a napkin with “probably fine” written on it.'},
 {title:'Martian toaster elected mayor.',text:'Its platform: lower taxes, higher temperatures. Approval rating is golden brown.'},
 {title:'Gravity recalled on Ceres.',text:'Customers may experience floating. Management insists this is an uplifting development.'},
 {title:'Psychic hotline misses deadline.',text:'They say they saw it coming. They also saw a very reasonable extension fee.'},
 {title:'Titan air now available in “extra air.”',text:'Same bottle. Bigger promise. Marketing has been given its own moon.'},
 {title:'Space pirates launch loyalty program.',text:'Get robbed nine times and your tenth robbery is free. Terms and surrender conditions apply.'},
 {title:'Mooncheese passes the sniff test.',text:'The inspector has no nose. The certificate is legally beautiful.'},
 {title:'Your autopilots requested a raise.',text:'I raised their chairs. Negotiations are going remarkably well.'},
 {title:'Asteroid renamed “Limited-Time Offer.”',text:'Astronomers say it is approaching fast. Sales says that is the whole point.'},
 {title:'Ceres snacks develop a following.',text:'Literally. Please do not feed the cargo after midnight. Or make eye contact.'},
 {title:'Local billionaire buys the concept of Tuesday.',text:'We have rescheduled all invoices to Blursday. Accounting is furious.'},
 {title:'Psychic predicts another psychic.',text:'The forecasts are nesting. We have contacted pest control.'},
 {title:'New wormhole has a gift shop.',text:'You exit through it before you enter. Keep the receipt. You already lost it.'},
 {title:'Revenue up. Standards missing.',text:'We checked under the desk. Found three credits and a tiny union representative.'},
 {title:'Corporate retreat goes too far.',text:'The board is now somewhere past Neptune. Morale at headquarters has never been higher.'},
];
export const RECEIPTS = {
 dispatch:['Cheese secured. Dignity optional.','Stamped, sealed, mildly radioactive.','The cargo signed its own waiver.','Another satisfied hypothetical customer.'],
 hire:['They came with references. All from themselves.','Employee of the month. Also the only employee.','The interview was mostly blinking.'],
 research:['Peer reviewed by a very agreeable rock.','Science has asked not to be credited.','The lab coat makes it official.'],
 milestone:['The accountants are making happy noises.','A bigger fleet. An even bigger parking problem.','We are going to need a larger loophole.'],
 claim:['The cheque is real. The client is debatable.','Paid in full. Do not ask what it was for.','Another beautiful abuse of a purchase order.'],
};
export function receipt(kind,n=0){const list=RECEIPTS[kind]??RECEIPTS.dispatch;return list[Math.abs(n)%list.length]}
