<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, onMounted, watch } from 'vue'
const { $api } = useNuxtApp()

const periods = ref([]); const indicators = ref([]); const evidenceTypes = ref([])
const selectedPeriod = ref(null); const selectedIndicator = ref(null); const selectedEvType = ref(null)
const myFiles = ref([]); const loading = ref(false); const uploading = ref(false)
const errorMsg = ref(''); const successMsg = ref('')
const file = ref(null)

const MAX_SIZE_MB = 10
const BLOCKED_EXTS = ['.exe', '.bat', '.cmd', '.sh', '.com', '.msi', '.dll']
const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip']

onMounted(async () => {
  try {
    const { data } = await $api.get('/api/periods/active')
    periods.value = data || []
    if (periods.value.length) selectedPeriod.value = periods.value[0].id
  } catch {}
  try {
    const { data } = await $api.get('/api/indicators?pageSize=100')
    indicators.value = data || []
  } catch {}
  loadMyFiles()
})

async function loadMyFiles() {
  loading.value = true
  try {
    const params = {}; if (selectedPeriod.value) params.period_id = selectedPeriod.value
    const { data } = await $api.get('/api/upload/mine', { params })
    myFiles.value = data.data || []
  } catch {}
  loading.value = false
}

async function loadEvTypes() {
  if (!selectedIndicator.value) return
  try {
    const { data } = await $api.get(`/api/indicators/${selectedIndicator.value}/evidence-types`)
    evidenceTypes.value = data || []
    if (evidenceTypes.value.length) selectedEvType.value = evidenceTypes.value[0].id
  } catch {}
}
watch(() => selectedIndicator.value, loadEvTypes)

function validateFile(f) {
  if (!f) return 'กรุณาเลือกไฟล์'
  const ext = '.' + f.name.split('.').pop().toLowerCase()
  if (BLOCKED_EXTS.includes(ext)) return `ไม่อนุญาตไฟล์ประเภท ${ext} (Unsupported Media Type)`
  if (f.size > MAX_SIZE_MB * 1024 * 1024) return `ไฟล์ใหญ่เกิน ${MAX_SIZE_MB}MB (Payload Too Large)`
  return null
}

async function upload() {
  errorMsg.value = ''; successMsg.value = ''
  const err = validateFile(file.value)
  if (err) { errorMsg.value = err; return }
  if (!selectedPeriod.value || !selectedIndicator.value || !selectedEvType.value) {
    errorMsg.value = 'กรุณาเลือกรอบ, ตัวชี้วัด, และประเภทหลักฐาน'; return
  }
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('file', file.value)
    fd.append('period_id', selectedPeriod.value)
    fd.append('indicator_id', selectedIndicator.value)
    fd.append('evidence_type_id', selectedEvType.value)
    await $api.post('/api/upload/mine', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    successMsg.value = 'อัปโหลดสำเร็จ!'
    file.value = null; loadMyFiles()
  } catch (e) {
    const status = e.response?.status
    if (status === 413) errorMsg.value = 'ไฟล์ใหญ่เกินกำหนด (>10MB)'
    else if (status === 415) errorMsg.value = 'ชนิดไฟล์ไม่รองรับ'
    else errorMsg.value = e.response?.data?.message || e.message
  }
  uploading.value = false
}

async function deleteFile(id) {
  if (!confirm('ลบไฟล์นี้?')) return
  try { await $api.delete(`/api/upload/mine/${id}`); loadMyFiles() }
  catch (e) { errorMsg.value = e.response?.data?.message || e.message }
}
</script>
<template>
  <div>
    <h1 class="text-xl font-bold mb-4">อัปโหลดหลักฐาน (Upload Evidence)</h1>

    <v-card class="mb-6">
      <v-card-title>อัปโหลดไฟล์ใหม่</v-card-title>
      <v-card-text>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <v-select v-model="selectedPeriod" :items="periods" item-title="name_th" item-value="id" label="รอบประเมิน" density="comfortable" />
          <v-select v-model="selectedIndicator" :items="indicators" item-title="name_th" item-value="id" label="ตัวชี้วัด" density="comfortable" />
          <v-select v-model="selectedEvType" :items="evidenceTypes" item-title="name_th" item-value="id" label="ประเภทหลักฐาน" density="comfortable" />
        </div>
        <v-file-input v-model="file" label="เลือกไฟล์" prepend-icon="mdi-paperclip" :rules="[f => !f || f.size <= MAX_SIZE_MB*1024*1024 || 'ไฟล์ใหญ่เกิน 10MB']"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.zip" show-size class="mb-2"
          :hint="`รองรับ: PDF, รูปภาพ, Word, ZIP (สูงสุด ${MAX_SIZE_MB}MB) — ห้าม .exe`" persistent-hint />
        <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-2" closable @click:close="errorMsg=''">{{ errorMsg }}</v-alert>
        <v-alert v-if="successMsg" type="success" variant="tonal" class="mb-2" closable @click:close="successMsg=''">{{ successMsg }}</v-alert>
        <v-btn :loading="uploading" color="primary" @click="upload" :disabled="!file" prepend-icon="mdi-upload">อัปโหลด</v-btn>
      </v-card-text>
    </v-card>

    <v-card>
      <v-card-title>ไฟล์หลักฐานที่อัปโหลดแล้ว</v-card-title>
      <v-card-text>
        <v-progress-linear v-if="loading" indeterminate class="mb-4" />
        <v-table v-if="myFiles.length" density="compact">
          <thead><tr><th>ชื่อไฟล์</th><th>ประเภท</th><th>ขนาด</th><th>วันที่</th><th>จัดการ</th></tr></thead>
          <tbody>
            <tr v-for="f in myFiles" :key="f.id">
              <td>{{ f.file_name }}</td>
              <td>{{ f.mime_type }}</td>
              <td>{{ (f.size_bytes / 1024).toFixed(1) }} KB</td>
              <td>{{ f.created_at }}</td>
              <td>
                <v-btn size="small" variant="text" color="error" @click="deleteFile(f.id)">ลบ</v-btn>
              </td>
            </tr>
          </tbody>
        </v-table>
        <div v-else-if="!loading" class="text-center text-grey py-6">ยังไม่มีไฟล์</div>
      </v-card-text>
    </v-card>
  </div>
</template>
