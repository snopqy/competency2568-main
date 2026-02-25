// import { createVuetify } from 'vuetify'
// import * as components from 'vuetify/components'
// import * as directives from 'vuetify/directives'

// export default defineNuxtPlugin((nuxtApp) => {
//   const vuetify = createVuetify({ components, directives })
//   nuxtApp.vueApp.use(vuetify)
// })

// plugins/vuetify.ts
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi'
import { md3 } from 'vuetify/blueprints'

const light = {
  dark: false,
  colors: {
    background: '#FFFAF5',       // ขาวนวล (cream อ่อน)
    surface: '#FFFFFF',          // ขาว
    'surface-variant': '#FFF0F5',
    primary: '#D81B60',          // ชมพูเข้ม (อ่านชัด)
    'primary-darken-1': '#AD1457',
    secondary: '#1E88E5',        // ฟ้าเข้ม (อ่านชัด)
    'secondary-darken-1': '#1565C0',
    accent: '#8E24AA',           // ม่วงเข้ม
    error: '#E53935',            // แดงเข้ม
    info: '#039BE5',             // ฟ้าเข้ม
    success: '#43A047',          // เขียวเข้ม
    warning: '#FB8C00',          // ส้มเข้ม
    'on-background': '#37474F',  // ตัวอักษรเทาเข้ม (อ่านง่าย)
    'on-surface': '#37474F',
  },
}
const dark = {
  dark: true,
  colors: {
    background: '#1A1A2E',       // น้ำเงินเข้มนุ่ม
    surface: '#16213E',          // น้ำเงินเข้ม
    'surface-variant': '#1F2B47',
    primary: '#F48FB1',          // ชมพูพาสเทล
    'primary-darken-1': '#F06292',
    secondary: '#90CAF9',        // ฟ้าพาสเทล
    'secondary-darken-1': '#64B5F6',
    accent: '#CE93D8',
    error: '#EF9A9A',
    info: '#81D4FA',
    success: '#A5D6A7',
    warning: '#FFE082',
  },
}

export default defineNuxtPlugin((nuxtApp) => {
  const vuetify = createVuetify({
    blueprint: md3,
    icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
    theme: {
      defaultTheme: 'light',     // 👈 ชื่อให้ตรงกับที่เราจะสลับ
      themes: { light, dark },
    },
  })
  nuxtApp.vueApp.use(vuetify)
})
