<template>
  <div class="container mx-auto px-4 py-12 max-w-md">
    <v-card>
      <v-card-title class="text-xl">สมัครสมาชิก</v-card-title>
      <v-card-text>
        <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
          <v-text-field v-model="form.name" label="ชื่อ-นามสกุล" :rules="[r => !!r || 'กรุณากรอกชื่อ']" prepend-inner-icon="mdi-account" required />
          <v-text-field v-model="form.email" label="อีเมล" type="email" :rules="[r => !!r || 'กรุณากรอกอีเมล', r => /.+@.+\..+/.test(r) || 'อีเมลไม่ถูกต้อง']" prepend-inner-icon="mdi-email-outline" required />
          <v-text-field v-model="form.password" label="รหัสผ่าน" :type="showPw ? 'text' : 'password'" :append-inner-icon="showPw ? 'mdi-eye-off' : 'mdi-eye'" @click:append-inner="showPw = !showPw" :rules="[r => !!r || 'กรุณากรอกรหัสผ่าน', r => r?.length >= 6 || 'อย่างน้อย 6 ตัวอักษร']" prepend-inner-icon="mdi-lock-outline" required />
          <v-text-field v-model="form.confirmPassword" label="ยืนยันรหัสผ่าน" :type="showPw ? 'text' : 'password'" :rules="[r => r === form.password || 'รหัสผ่านไม่ตรงกัน']" prepend-inner-icon="mdi-lock-check" required />

          <v-alert v-if="errorMsg" type="error" density="comfortable" variant="tonal">{{ errorMsg }}</v-alert>
          <v-alert v-if="successMsg" type="success" density="comfortable" variant="tonal">{{ successMsg }}</v-alert>

          <v-card-actions class="px-0">
            <NuxtLink to="/login"><v-btn variant="text">มีบัญชีอยู่แล้ว? เข้าสู่ระบบ</v-btn></NuxtLink>
            <v-spacer />
            <v-btn :loading="loading" color="primary" type="submit" :disabled="!isValid">สมัครสมาชิก</v-btn>
          </v-card-actions>
        </form>
      </v-card-text>
    </v-card>
  </div>
</template>

<script setup>
definePageMeta({ layout: 'auth-login', ssr: false })
import { ref, computed } from 'vue'

const { $api } = useNuxtApp()
const router = useRouter()

const form = ref({ name: '', email: '', password: '', confirmPassword: '' })
const showPw = ref(false)
const loading = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

const isValid = computed(() => {
  return form.value.name && form.value.email && form.value.password &&
    form.value.password.length >= 6 && form.value.password === form.value.confirmPassword
})

async function onSubmit() {
  if (!isValid.value) return
  errorMsg.value = ''
  successMsg.value = ''
  loading.value = true
  try {
    await $api.post('/api/auth/register', {
      name: form.value.name,
      email: form.value.email,
      password: form.value.password,
    })
    successMsg.value = 'สมัครสมาชิกสำเร็จ! กำลังไปหน้าเข้าสู่ระบบ...'
    setTimeout(() => router.push('/login'), 1500)
  } catch (e) {
    errorMsg.value = e.response?.data?.message || e.message || 'Registration failed'
  } finally {
    loading.value = false
  }
}
</script>
