<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, onMounted } from 'vue'

const { $api } = useNuxtApp()
const loading = ref(true)
const search = ref('')
const users = ref([])
const totalItems = ref(0)
const options = ref({ page: 1, itemsPerPage: 10, sortBy: [] })

const headers = [
  { title: 'ID', key: 'id', width: '60px' },
  { title: 'ชื่อ', key: 'name_th' },
  { title: 'Email', key: 'email' },
  { title: 'Role', key: 'role' },
  { title: 'แผนก', key: 'department_id' },
  { title: 'สถานะ', key: 'status' },
]

const roleColor = (r) => ({ admin: 'error', evaluator: 'info', evaluatee: 'success' })[r] || 'grey'

async function loadItems({ page, itemsPerPage, sortBy } = {}) {
  loading.value = true
  try {
    const p = page || options.value.page
    const ps = itemsPerPage || options.value.itemsPerPage
    const sort = sortBy?.[0] ? `${sortBy[0].key}:${sortBy[0].order}` : ''
    const params = new URLSearchParams({ page: p, itemsPerPage: ps })
    if (search.value) params.set('q', search.value)
    if (sort) params.set('sort', sort)
    const { data } = await $api.get(`/api/users/server?${params}`)
    users.value = data.items || data.data || []
    totalItems.value = data.total || data.meta?.total || 0
  } catch (e) { console.error(e) }
  loading.value = false
}

onMounted(() => loadItems())

function onUpdate(opts) {
  options.value = opts
  loadItems(opts)
}
</script>

<template>
  <div class="container mx-auto px-4 py-6">
    <h1 class="text-2xl font-bold mb-4">จัดการผู้ใช้</h1>

    <v-card>
      <v-card-text>
        <v-text-field
          v-model="search"
          label="ค้นหา ชื่อ/อีเมล"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          density="compact"
          class="mb-4"
          clearable
          @update:modelValue="loadItems()"
        />

        <v-data-table-server
          :headers="headers"
          :items="users"
          :items-length="totalItems"
          :loading="loading"
          :items-per-page="options.itemsPerPage"
          @update:options="onUpdate"
          class="elevation-0"
        >
          <template #item.role="{ item }">
            <v-chip :color="roleColor(item.role)" size="small" label>{{ item.role }}</v-chip>
          </template>
          <template #item.status="{ item }">
            <v-chip :color="item.status === 'active' ? 'success' : 'grey'" size="small" label>
              {{ item.status || 'active' }}
            </v-chip>
          </template>
        </v-data-table-server>
      </v-card-text>
    </v-card>
  </div>
</template>
