import http from '@/axios/index.js'

export function accountList(accountId, size) {
    return http.get('/account/list', {params: {accountId, size}});
}

export function accountAdd(email,token) {
    return http.post('/account/add', {email,token})
}

export function accountSetName(accountId,name) {
    return http.put('/account/setName', {name,accountId})
}

export function accountDelete(accountId) {
    return http.delete('/account/delete', {params: {accountId}})
}

export function accountSetAllReceive(accountId) {
    return http.put('/account/setAllReceive', {accountId})
}

// 获取账号的Telegram配置
export function getTelegramConfig(accountId) {
    return http.get(`/account/${accountId}/telegram`);
}

// 更新账号的Telegram配置
export function updateTelegramConfig(accountId, data) {
    return http.put(`/account/${accountId}/telegram`, data);
}

// 测试Telegram配置
export function testTelegramConfig(accountId) {
    return http.post(`/account/${accountId}/telegram/test`);
}

