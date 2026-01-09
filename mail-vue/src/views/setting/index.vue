<template>
  <div class="box">
    <div class="container">
      <div class="title">{{$t('profile')}}</div>
      <div class="item">
        <div>{{$t('username')}}</div>
        <div>
          <span v-if="setNameShow" class="edit-name-input">
            <el-input v-model="accountName"  ></el-input>
            <span class="edit-name" @click="setName">
             {{$t('save')}}
            </span>
          </span>
          <span v-else class="user-name">
            <span >{{ userStore.user.name }}</span>
            <span class="edit-name" @click="showSetName">
             {{$t('change')}}
            </span>
          </span>
        </div>
      </div>
      <div class="item">
        <div>{{$t('emailAccount')}}</div>
        <div>{{ userStore.user.email }}</div>
      </div>
      <div class="item">
        <div>{{$t('password')}}</div>
        <div>
          <el-button type="primary" @click="pwdShow = true">{{$t('changePwdBtn')}}</el-button>
        </div>
      </div>
    </div>

    <!-- Telegram通知配置 -->
    <div class="container" style="margin-top: 20px;">
      <div class="title">{{ $t('telegramNotification') }}</div>

      <!-- 账号选择器 -->
      <div class="item">
        <div>{{ $t('selectAccount') }}</div>
        <div>
          <el-select v-model="selectedAccountId" @change="loadTelegramConfig" style="width: 100%;">
            <el-option
              v-for="acc in accountList"
              :key="acc.accountId"
              :label="acc.email"
              :value="acc.accountId"
            />
          </el-select>
        </div>
      </div>

      <!-- TG配置表单 -->
      <div v-if="selectedAccountId" class="tg-config-section">
        <!-- Bot Token -->
        <div class="item">
          <div>{{ $t('tgBotToken') }}</div>
          <div style="width: 100%;">
            <el-input
              v-model="telegramConfig.tgBotToken"
              placeholder="1234567890:ABCdefGHIjklMNOpqrsTUVwxyz"
              type="password"
              show-password
            />
            <el-link
              type="primary"
              href="https://t.me/BotFather"
              target="_blank"
              style="margin-top: 5px; font-size: 12px;"
            >
              {{ $t('howToCreateBot') }}
            </el-link>
          </div>
        </div>

        <!-- Chat ID -->
        <div class="item">
          <div>{{ $t('tgChatId') }}</div>
          <div style="width: 100%;">
            <el-input
              v-model="telegramConfig.tgChatId"
              :placeholder="$t('tgChatIdPlaceholder')"
            />
            <el-link
              type="primary"
              href="https://t.me/userinfobot"
              target="_blank"
              style="margin-top: 5px; font-size: 12px;"
            >
              {{ $t('howToGetChatId') }}
            </el-link>
          </div>
        </div>

        <!-- 消息显示设置 -->
        <div class="item">
          <div>{{ $t('messageSettings') }}</div>
          <div class="tg-msg-options">
            <div class="tg-msg-row">
              <span class="tg-msg-label">{{ $t('from') }}</span>
              <el-select v-model="telegramConfig.tgMsgFrom" style="flex: 1;">
                <el-option :label="$t('show')" value="show" />
                <el-option :label="$t('hide')" value="hide" />
                <el-option :label="$t('onlyName')" value="only-name" />
              </el-select>
            </div>

            <div class="tg-msg-row">
              <span class="tg-msg-label">{{ $t('recipient') }}</span>
              <el-select v-model="telegramConfig.tgMsgTo" style="flex: 1;">
                <el-option :label="$t('show')" value="show" />
                <el-option :label="$t('hide')" value="hide" />
              </el-select>
            </div>

            <div class="tg-msg-row">
              <span class="tg-msg-label">{{ $t('emailText') }}</span>
              <el-select v-model="telegramConfig.tgMsgText" style="flex: 1;">
                <el-option :label="$t('show')" value="show" />
                <el-option :label="$t('hide')" value="hide" />
              </el-select>
            </div>
          </div>
        </div>

        <!-- 启用状态 -->
        <div class="item">
          <div>{{ $t('status') }}</div>
          <div>
            <el-switch
              v-model="telegramConfig.tgBotStatus"
              :active-value="0"
              :inactive-value="1"
            />
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="item">
          <div></div>
          <div style="display: flex; gap: 10px;">
            <el-button
              type="primary"
              :loading="saveLoading"
              @click="saveTelegramConfig"
            >
              {{ $t('save') }}
            </el-button>
            <el-button
              :loading="testLoading"
              @click="testTgConfig"
            >
              {{ $t('sendTestMessage') }}
            </el-button>
          </div>
        </div>
      </div>

      <el-alert
        v-if="!selectedAccountId"
        :title="$t('pleaseSelectAccount')"
        type="info"
        :closable="false"
        style="margin-top: 10px;"
      />
    </div>

    <div class="del-email" v-perm="'my:delete'">
      <div class="title">{{$t('deleteUser')}}</div>
      <div style="color: var(--regular-text-color);">
        {{$t('delAccountMsg')}}
      </div>
      <div>
        <el-button type="primary" @click="deleteConfirm">{{$t('deleteUserBtn')}}</el-button>
      </div>
    </div>
    <el-dialog v-model="pwdShow" :title="$t('changePassword')" width="340">
      <div class="update-pwd">
        <el-input type="password" :placeholder="$t('newPassword')" v-model="form.password" autocomplete="off"/>
        <el-input type="password" :placeholder="$t('confirmPassword')" v-model="form.newPwd" autocomplete="off"/>
        <el-button type="primary" :loading="setPwdLoading" @click="submitPwd">{{$t('save')}}</el-button>
      </div>
    </el-dialog>
  </div>
</template>
<script setup>
import {reactive, ref, defineOptions, onMounted} from 'vue'
import {resetPassword, userDelete} from "@/request/my.js";
import {useUserStore} from "@/store/user.js";
import router from "@/router/index.js";
import {accountSetName, getTelegramConfig, updateTelegramConfig, testTelegramConfig} from "@/request/account.js";
import {useAccountStore} from "@/store/account.js";
import {useI18n} from "vue-i18n";

const { t } = useI18n()
const accountStore = useAccountStore()
const userStore = useUserStore();
const setPwdLoading = ref(false)
const setNameShow = ref(false)
const accountName = ref(null)

// Telegram配置相关
const selectedAccountId = ref(null);
const accountList = ref([]);
const saveLoading = ref(false);
const testLoading = ref(false);

const telegramConfig = reactive({
  tgBotStatus: 1,
  tgBotToken: '',
  tgChatId: '',
  tgMsgFrom: 'only-name',
  tgMsgTo: 'show',
  tgMsgText: 'hide'
});

defineOptions({
  name: 'setting'
})

function showSetName() {
  accountName.value = userStore.user.name
  setNameShow.value = true
}

function setName() {

  if (!accountName.value) {
    ElMessage({
      message: t('emptyUserNameMsg'),
      type: 'error',
      plain: true,
    })
    return;
  }

  setNameShow.value = false
  let name = accountName.value

  if (name === userStore.user.name) {
    return
  }

  userStore.user.name = accountName.value

  accountSetName(userStore.user.accountId,name).then(() => {
    ElMessage({
      message: t('saveSuccessMsg'),
      type: 'success',
      plain: true,
    })

    accountStore.changeUserAccountName = name

  }).catch(() => {
    userStore.user.name = name
  })
}

const pwdShow = ref(false)
const form = reactive({
  password: '',
  newPwd: '',
})

const deleteConfirm = () => {
  ElMessageBox.confirm(t('delAccountConfirm'), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning'
  }).then(() => {
    userDelete().then(() => {
      localStorage.removeItem('token');
      router.replace('/login');
      ElMessage({
        message: t('delSuccessMsg'),
        type: 'success',
        plain: true,
      })
    })
  })
}


function submitPwd() {

  if (!form.password) {
    ElMessage({
      message: t('emptyPwdMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (form.password.length < 6) {
    ElMessage({
      message: t('pwdLengthMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (form.password !== form.newPwd) {
    ElMessage({
      message: t('confirmPwdFailMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  setPwdLoading.value = true
  resetPassword(form.password).then(() => {
    ElMessage({
      message: t('saveSuccessMsg'),
      type: 'success',
      plain: true,
    })
    pwdShow.value = false
    setPwdLoading.value = false
    form.password = ''
    form.newPwd = ''
  }).catch(() => {
    setPwdLoading.value = false
  })

}

// 加载TG配置
async function loadTelegramConfig() {
  if (!selectedAccountId.value) return;

  try {
    const res = await getTelegramConfig(selectedAccountId.value);
    Object.assign(telegramConfig, res.data);
  } catch (e) {
    ElMessage.error(t('loadFailed'));
  }
}

// 保存TG配置
async function saveTelegramConfig() {
  saveLoading.value = true;

  try {
    await updateTelegramConfig(selectedAccountId.value, telegramConfig);
    ElMessage.success(t('saveSuccessMsg'));
  } catch (e) {
    ElMessage.error(e.message || t('saveFailed'));
  } finally {
    saveLoading.value = false;
  }
}

// 测试TG配置
async function testTgConfig() {
  if (!telegramConfig.tgBotToken || !telegramConfig.tgChatId) {
    ElMessage.warning(t('tgConfigIncomplete'));
    return;
  }

  testLoading.value = true;

  try {
    await testTelegramConfig(selectedAccountId.value);
    ElMessage.success(t('testMessageSent'));
  } catch (e) {
    ElMessage.error(e.message || t('saveFailed'));
  } finally {
    testLoading.value = false;
  }
}

// 初始化 - 加载账号列表
onMounted(async () => {
  if (userStore.user.account) {
    selectedAccountId.value = userStore.user.account.accountId;
    accountList.value = [userStore.user.account];
    await loadTelegramConfig();
  }
});

</script>
<style scoped lang="scss">
.box {
  padding: 40px 40px;

  @media (max-width: 767px) {
    padding: 30px 30px;
  }

  .update-pwd {
    display: flex;
    flex-direction: column;
    gap: 15px;
  }

  .title {
    font-size: 18px;
    font-weight: bold;
  }

  .container {
    font-size: 14px;
    display: grid;
    gap: 20px;
    margin-bottom: 40px;

    .item {
      display: grid;
      grid-template-columns: 50px 1fr;
      gap: 140px;
      position: relative;
      .user-name {
        display: grid;
        grid-template-columns: auto 1fr;
        span:first-child {
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
        }
      }

      .edit-name-input {
        position: absolute;
        bottom: -6px;
        .el-input {
          width: min(200px,calc(100vw - 222px));
        }
      }

      .edit-name {
        color: #4dabff;
        padding-left: 10px;
        cursor: pointer;
      }

      @media (max-width: 767px) {
        gap: 70px;
      }

      div:first-child {
        font-weight: bold;
      }

      div:last-child {
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
    }
  }

  .del-email {
    font-size: 14px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .tg-config-section {
    margin-top: 15px;
  }

  .tg-msg-options {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .tg-msg-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .tg-msg-label {
    min-width: 80px;
    font-size: 14px;
    color: var(--regular-text-color);
  }
}
</style>
