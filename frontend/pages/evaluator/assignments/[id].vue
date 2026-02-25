<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, onMounted } from 'vue'
const { $api } = useNuxtApp()
const route = useRoute()
const id = route.params.id
const assignment = ref(null)
const indicators = ref([])
const results = ref([])
const loading = ref(true)
const saving = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

onMounted(async () => {
  try {
    const { data: asgData } = await $api.get(`/api/assignments/${id}`)
    assignment.value = asgData.data || asgData

    // Load indicators
    const { data: indData } = await $api.get('/api/indicators-crud?pageSize=100')
    indicators.value = indData.items || []

    // Load existing results for this assignment
    const { data: resData } = await $api.get('/api/results', {
      params: { evaluatee_id: assignment.value.evaluatee_id, evaluator_id: assignment.value.evaluator_id, period_id: assignment.value.period_id, pageSize: 100 }
    })
    const existing = resData.items || []

    // Map results to indicators
    results.value = indicators.value.map(ind => {
      const ex = existing.find(r => r.indicator_id == ind.id)
      return {
        indicator_id: ind.id, indicator_code: ind.code, indicator_name: ind.name_th,
        topic_id: ind.topic_id, type: ind.type,
        score: ex ? ex.score : null,
        value_yes_no: ex ? ex.value_yes_no : null,
        notes: ex ? ex.notes : '',
        status: ex ? ex.status : 'draft',
        result_id: ex ? ex.id : null
      }
    })
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
})

async function saveAll() {
  saving.value = true; errorMsg.value = ''; successMsg.value = ''
  try {
    for (const r of results.value) {
      const payload = {
        period_id: assignment.value.period_id,
        evaluatee_id: assignment.value.evaluatee_id,
        evaluator_id: assignment.value.evaluator_id,
        topic_id: r.topic_id, indicator_id: r.indicator_id,
        score: r.type === 'score_1_4' ? r.score : null,
        value_yes_no: r.type === 'yes_no' ? r.value_yes_no : null,
        notes: r.notes
      }
      if (r.result_id) {
        await $api.put(`/api/results/${r.result_id}`, payload)
      } else {
        const { data } = await $api.post('/api/results', payload)
        r.result_id = data.data?.id
      }
    }
    successMsg.value = 'บันทึกสำเร็จ!'
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  saving.value = false
}

async function submitAll() {
  saving.value = true; errorMsg.value = ''; successMsg.value = ''
  try {
    await saveAll()
    for (const r of results.value) {
      if (r.result_id) {
        await $api.patch(`/api/results/${r.result_id}/submit`)
        r.status = 'submitted'
      }
    }
    successMsg.value = 'ส่งผลประเมินสำเร็จ!'
  } catch (e) {
    errorMsg.value = e.response?.data?.error === 'EVIDENCE_REQUIRED' ? 'ต้องแนบหลักฐานก่อนส่ง (ตัวชี้วัด yes_no ที่ตอบ "ใช่" ต้องมีไฟล์แนบ)' : e.response?.data?.message || e.message
  }
  saving.value = false
}

const statusColor = (s) => ({ draft: 'warning', submitted: 'success' })[s] || 'grey'
</script>
<template>
  <div>
    <NuxtLink to="/evaluator/assignments" class="no-underline"><v-btn variant="text" prepend-icon="mdi-arrow-left" class="mb-4">กลับ</v-btn></NuxtLink>
    <h1 class="text-xl font-bold mb-2">ให้คะแนน — Assignment #{{ id }}</h1>
    <v-progress-linear v-if="loading" indeterminate class="mb-4" />
    <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-3" closable @click:close="errorMsg=''">{{ errorMsg }}</v-alert>
    <v-alert v-if="successMsg" type="success" variant="tonal" class="mb-3" closable @click:close="successMsg=''">{{ successMsg }}</v-alert>

    <template v-if="!loading && assignment">
      <v-card class="mb-4">
        <v-card-text>
          <div class="grid grid-cols-2 gap-2">
            <div><strong>ครู:</strong> {{ assignment.evaluatee_name }}</div>
            <div><strong>รอบ:</strong> {{ assignment.period_name }}</div>
          </div>
        </v-card-text>
      </v-card>

      <v-card>
        <v-table density="comfortable">
          <thead><tr><th>ตัวชี้วัด</th><th>ประเภท</th><th>คะแนน/ค่า</th><th>หมายเหตุ</th><th>สถานะ</th></tr></thead>
          <tbody>
            <tr v-for="r in results" :key="r.indicator_id">
              <td class="py-2"><div class="font-medium">{{ r.indicator_code }}</div><div class="text-caption">{{ r.indicator_name }}</div></td>
              <td><v-chip :color="r.type === 'score_1_4' ? 'blue' : 'orange'" size="small" label>{{ r.type }}</v-chip></td>
              <td style="min-width:120px">
                <v-select v-if="r.type === 'score_1_4'" v-model="r.score" :items="[1,2,3,4]" density="compact" hide-details variant="outlined" style="max-width:100px" />
                <v-select v-else-if="r.type === 'yes_no'" v-model="r.value_yes_no" :items="[{title:'ใช่',value:1},{title:'ไม่ใช่',value:0}]" item-title="title" item-value="value" density="compact" hide-details variant="outlined" style="max-width:100px" />
              </td>
              <td><v-text-field v-model="r.notes" density="compact" hide-details variant="outlined" placeholder="หมายเหตุ" /></td>
              <td><v-chip :color="statusColor(r.status)" size="small" label>{{ r.status }}</v-chip></td>
            </tr>
          </tbody>
        </v-table>
        <v-card-actions>
          <v-spacer />
          <v-btn :loading="saving" color="primary" variant="tonal" @click="saveAll" prepend-icon="mdi-content-save">บันทึก (Draft)</v-btn>
          <v-btn :loading="saving" color="success" variant="flat" @click="submitAll" prepend-icon="mdi-check-circle">ยืนยันและส่ง</v-btn>
        </v-card-actions>
      </v-card>
    </template>
  </div>
</template>
<style scoped>.no-underline { text-decoration: none; color: inherit; }</style>
