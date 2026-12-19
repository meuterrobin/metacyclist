/* Configuration publique : adresse du projet Supabase et clé publiable (faite pour être dans le navigateur). */
window.MC_CONFIG = {
  supabaseUrl: 'https://svvrnuahdpioebiztbtu.supabase.co',
  supabaseKey: 'sb_publishable_dNX4k0tlLinmlepjBRwGaQ_-YqrOI2V',
  // Éditeur du site, affiché dans les pages légales. À compléter : adresse de contact, adresse postale, numéro d'entreprise.
  legal: { name: 'Robin Meuter', email: '', address: '', company: '' },
  // Vente du test aux cyclistes non coachés. Tant que payLink est vide, la vente n'est pas ouverte et aucun prix n'est affiché.
  payLink: '',
  price: 20,
  // E-mail de confirmation tel que l'athlète le voit dans sa boîte (à mettre à jour quand l'envoi sera personnalisé).
  mail: { from: 'Supabase Auth', subject: 'Confirm your email address', button: 'Confirm email address' },
  // Vidéo de démonstration affichée sur la page d'accueil (adresse d'intégration). Vide = pas de vidéo.
  demoVideo: ''
};
