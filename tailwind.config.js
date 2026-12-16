module.exports = {
  content: ['./hanania/*.html', './hanania/js/*.js'],
  corePlugins: { preflight: false }, // CSS lama masih mengatur tata letak
  theme: { extend: {
    colors: { daun: '#486C2F', bata: '#8B2626', jeruk: '#EF6905', krem: '#FBF7DF', pasir: '#e4dfbf' },
    boxShadow: { lembut: '0 6px 20px -8px rgb(72 108 47 / .22)', angkat: '0 16px 32px -12px rgb(72 108 47 / .35)' },
    keyframes: {
      naik: { from: { opacity: 0, transform: 'translateY(14px)' }, to: { opacity: 1, transform: 'none' } },
      dialogMuncul: { from: { opacity: 0, transform: 'scale(.94)' }, to: { opacity: 1, transform: 'none' } }
    }
  } }
};
