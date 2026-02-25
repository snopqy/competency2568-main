<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, watch, onMounted } from 'vue'
const { $api } = useNuxtApp()

const search = ref('')
const items = ref([])
const total = ref(0)
const loading = ref(false)
const dialog = ref(false)
const editMode = ref(false)
const form = ref({ topic_id: '', code: '', name_th: '', description: '', type: 'score_1_4', weight: 1, min_score: 1, max_score: 4, active: 1 })
const errorMsg = ref('')
const topics = ref([])
const options = ref({ page: 1, itemsPerPage: 10, sortBy: [{ key: 'id', order: 'desc' }] })

const headers = [
  { title: 'ID', key: 'id', width: '60px' },
  { title: 'รหัส', key: 'code' },
  { title: 'ชื่อตัวชี้วัด', key: 'name_th' },
  { title: 'หัวข้อ', key: 'topic_title' },
  { title: 'ประเภท', key: 'type', width: '120px' },
  { title: 'น้ำหนัก', key: 'weight', width: '90px' },
  { title: 'จัดการ', key: 'actions', sortable: false, width: '150px' },
]

async function load() {
  loading.value = true
  try {
    const sortKey = options.value.sortBy?.[0]?.key || 'id'
    const sortDir = options.value.sortBy?.[0]?.order || 'desc'
    const { data } = await $api.get('/api/indicators-crud', {
      params: { page: options.value.page, pageSize: options.value.itemsPerPage, sort: `${sortKey}:${sortDir}`, q: search.value }
    })
    items.value = data.items; total.value = data.meta.total
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
}

async function loadTopics() {
  try {
    const { data } = await $api.get('/api/topics?pageSize=100')
    topics.value = data.items || []
  } catch {}
}

onMounted(() => { load(); loadTopics() })
watch(options, load, { deep: true })
watch(search, () => { options.value.page = 1; load() })

function openCreate() {
  editMode.value = false; form.value = { topic_id: '', code: '', name_th: '', description: '', type: 'score_1_4', weight: 1, min_score: 1, max_score: 4, active: 1 }
  errorMsg.value = ''; dialog.value = true
}
function openEdit(item) {
  editMode.value = true; form.value = { ...item }; errorMsg.value = ''; dialog.value = true
}

async function save() {
  errorMsg.value = ''
  try {
    if (editMode.value) { await $api.put(`/api/indicators-crud/${form.value.id}`, form.value) }
    else { await $api.post('/api/indicators-crud', form.value) }
    dialog.value = false; load()
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
}

async function remove(id) {
  if (!confirm('ยืนยันการลบ?')) return
  try { await $api.delete(`/api/indicators-crud/${id}`); load() }
  catch (e) { errorMsg.value = e.response?.data?.message || e.message }
}
</script>

<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-xl font-bold">จัดการตัวชี้วัด (Indicators)</h1>
      <v-btn color="primary" @click="openCreate" prepend-icon="mdi-plus">เพิ่มตัวชี้วัด</v-btn>
    </div>
    <v-text-field v-model="search" label="ค้นหา..." density="comfortable" hide-details class="mb-4" prepend-inner-icon="mdi-magnify" clearable />
    <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-3" closable @click:close="errorMsg=''">{{ errorMsg }}</v-alert>
    <v-card>
      <v-data-table-server v-model:items-per-page="options.itemsPerPage" v-model:page="options.page"
        :items-length="total" :items="items" :loading="loading" :headers="headers"
        :sort-by="options.sortBy" @update:sort-by="s => options.sortBy = s">
        <template #item.type="{ item }">
          <v-chip :color="item.type === 'score_1_4' ? 'blue' : 'orange'" size="small" label>{{ item.type }}</v-chip>
        </template>
        <template #item.actions="{ item }">
          <v-btn size="small" variant="text" color="primary" @click="openEdit(item)">แก้ไข</v-btn>
          <v-btn size="small" variant="text" color="error" @click="remove(item.id)">ลบ</v-btn>
        </template>
      </v-data-table-server>
    </v-card>

    <v-dialog v-model="dialog" max-width="550">
      <v-card>
        <v-card-title>{{ editMode ? 'แก้ไขตัวชี้วัด' : 'เพิ่มตัวชี้วัด' }}</v-card-title>
        <v-card-text>
          <v-select v-model="form.topic_id" :items="topics" item-title="title_th" item-value="id" label="หัวข้อ" class="mb-2" />
          <v-text-field v-model="form.code" label="รหัส" class="mb-2" />
          <v-text-field v-model="form.name_th" label="ชื่อตัวชี้วัด" class="mb-2" />
          <v-textarea v-model="form.description" label="คำอธิบาย" rows="2" class="mb-2" />
          <v-select v-model="form.type" :items="['score_1_4','yes_no','file_url']" label="ประเภท" class="mb-2" />
          <v-text-field v-model.number="form.weight" label="น้ำหนัก" type="number" class="mb-2" />
          <v-alert v-if="errorMsg" type="error" variant="tonal" density="compact">{{ errorMsg }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer /><v-btn variant="text" @click="dialog=false">ยกเลิก</v-btn>
          <v-btn color="primary" @click="save">{{ editMode ? 'อัปเดต' : 'สร้าง' }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
