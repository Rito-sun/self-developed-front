new Vue({
    el: '#app',
    data() {
      return {
        activeIndex: '4-1',      // 当前导航选中的菜单项
        searchKeyword: '',
        tableData: [],         // 表格数据
        loading: false,        // 加载状态
        userId: 0,             // 用户ID
        userRole: 0,           // 用户角色
        pageNum: 1,            // 当前页码
        pageSize: 10,          // 每页显示条数
        sortField: 'created_at', // 排序字段
        sortOrder: 'desc',     // 排序顺序
        count: 0,              // 总记录数
        roles: [], // 新增：存储所有角色（ID + 名称）
        addUserDialog: false, // 是否显示添加用户的弹窗
        updateUserDialog: false, // 是否显示修改用户的弹窗
        currentUser: {}, // 当前被选中的用户数据
        newUser: {
          userName: '',
          userPwd:'',
          userEmail: '',
          userPhone:'',
        },
        searchTimeout: null, // 新增：防抖定时器
      };
    },
    created() {
      this.fetchAllRoles().then(() => {
        this.fetchTableData(); // 角色数据加载完成后再获取用户数据
      });
    },
    methods: {
      // 修改：使用防抖处理搜索输入
      handleSearch() {
        // 清除之前的定时器
        if (this.searchTimeout) {
          clearTimeout(this.searchTimeout);
        }

        // 设置新的定时器，延迟500毫秒后执行搜索
        this.searchTimeout = setTimeout(() => {
          console.log(`搜索关键词: ${this.searchKeyword}`);
          this.pageNum = 1; // 搜索时重置到第一页
          this.fetchTableData();
        }, 500); // 延迟500ms，避免频繁请求
      },

      // 也可以提供一个立即搜索的方法（如果需要）
      searchImmediately() {
        if (this.searchTimeout) {
          clearTimeout(this.searchTimeout);
        }
        console.log(`立即搜索: ${this.searchKeyword}`);
        this.pageNum = 1;
        this.fetchTableData();
      },



      // 实时更新搜索关键词
      updateSearch(value) {
        this.searchKeyword = value;
        console.log(`查询来自: ${value}`);
      },

      // 搜索后端数据
      filterTable() {
        console.log(`查询来自: ${this.searchKeyword}`);
        this.fetchTableData();
      },

      // 获取表格数据，支持带参数的搜索
      fetchTableData() {
        // 从 Cookie 中获取用户信息
        const userInfoEncoded = Cookies.get('userInfo');
        if (userInfoEncoded) {
          const userInfoDecoded = decodeURIComponent(userInfoEncoded);
          const userInfo = JSON.parse(userInfoDecoded);
          console.log(userInfo);
          this.userId = userInfo.userId;
          this.userRole = userInfo.roleId;


          console.log(`用户ID: ${this.userId}, 用户角色: ${this.userRole}`);
        }

        this.loading = true;
        console.log('使用参数从后端获取表数据:', {
          userId: this.userId,
          userRole: this.userRole,
          searchKeyword: this.searchKeyword,
          pageNum: this.pageNum,
          pageSize: this.pageSize,
          sortField: this.sortField,
          sortOrder: this.sortOrder,
        });

        // 使用 Axios 发送请求到后端
        axios.get('http://127.0.0.1:8081/sd/user/getAllUsers', {
          params: {
            userId: this.userId,
            userRole: this.userRole,
            searchKeyword: this.searchKeyword,
            pageNum: this.pageNum,
            pageSize: this.pageSize,
            sortField: this.sortField,
            sortOrder: this.sortOrder,
          }
        }).then(response => {
              console.log('后端返回的数据:', response.data);
              // 假设后端返回的数据在 response.data.repairRequest
              this.tableData = response.data.data.userList.map(item => ({
                userId: item.userId,
                userName: item.userName,
                userEmail: item.userEmail,
                roleId: item.roleId,
                userBio: item.userBio,
                userPhone: item.userPhone,
                userCreatedAt: item.userCreatedAt,
              }));
              this.count = response.data.data.count; // 总记录数
            })
            .catch(error => {
              console.error('获取表数据时出错:', error);
              this.$message.error('获取数据失败，请稍后再试。');
            })
            .finally(() => {
              this.loading = false;
            });
      },

      // 新增：获取所有角色
      fetchAllRoles() {
        return axios.get('http://127.0.0.1:8081/sd/role/list')
            .then(response => {
              console.log('后端返回的角色数据:', response.data);
              // 从 response.data 中提取 data 字段（角色数组）
              const roleData = response.data.data || [];
              // 确保 roleData 是数组
              this.roles = Array.isArray(roleData) ? roleData : [];
              // console.log('处理后的 roles 数组:', this.roles);
            })
            .catch(error => {
              console.error('获取角色列表失败:', error);
              this.$message.error('获取角色列表失败，请稍后再试');
              this.roles = [];
            });
      },
      // 辅助方法：根据 roleId 找角色名称（表格展示用）
      getRoleName(roleId) {
        const role = this.roles.find(r => r.roleId === roleId);
        return role ? role.roleName : '未知角色';
      },

      handleSelect(index) {
        this.showModel = parseInt(index); // 切换页面
      },

      handleSearch() {
        this.filterTable();
      },

      handleSortChange({ prop, order }) {
        // 传递排序参数到后端
        this.sortField = prop;
        this.sortOrder = order === 'ascending' ? 'asc' : 'desc';
        this.fetchTableData();
      },

      viewUserDetails(user) {
        this.$alert(
          `<h3>用户详情：</h3>
          用户ID：${user.userId} <br>
          用户名称：${user.userName} <br>
          用户邮箱：${user.userEmail} <br>
          用户简介：${user.userBio} <br>
          用户角色：${user.roleId} <br>
          用户手机号：${user.userPhone} <br>
          创建时间：${user.userCreatedAt}`,
          '用户详情',
          {
            dangerouslyUseHTMLString: true,
            confirmButtonText: '确定'
          }
        );
      },


      // 修改订单
      updateUser(user) {
        // 深拷贝订单数据，确保 user_id 被传递
        this.currentUser = {
          userId: user.userId,
          userName: user.userName ,
          userEmail: user.userEmail,
          roleId: user.roleId,
          userPhone :user.userPhone,
          userBio:user.userBio,
        };
        this.updateUserDialog = true; // 打开弹窗
      },

      submitUpdatedUser() {
        // 确保 user_id 存在
        if (!this.currentUser.userId) {
          this.$message.error('用户 ID 缺失，无法提交修改！');
          return;
        }

        axios.post('http://127.0.0.1:8081/sd/user/updateUser', this.currentUser, {
          headers: {
            'Content-Type': 'application/json',
          },
        }).then((response) => {
              if (response.data.code === 200) {
                this.$message.success('用户修改成功！');
                this.fetchTableData(); // 刷新表格数据
                this.updateUserDialog = false; // 关闭弹窗
              } else {
                this.$message.error(`用户失败：${response.data.message}`);
              }
            })
            .catch((error) => {
              console.error('修改用户失败:', error);
              this.$message.error(`修改用户失败：${error.response?.data?.message || error.message}`);
            });
      },

      deleteUser(user) {
        // this.$confirm(
        //   `确认删除用户 ID ${user.userId} 吗？`,
        //   '删除确认',
        //   {
        //     confirmButtonText: '确定',
        //     cancelButtonText: '取消',
        //     type: 'warning',
        //   }
        // )
        this.$prompt('请输入密码以确认删除', '删除确认', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          inputType: 'password',
          inputValidator: (value) => {
            // 密码验证逻辑
            if (!value) {
              return '密码不能为空';
            }
            if (value.length > 30) {
              return '密码长度不能超过30位';
            }
            if (/\s/.test(value)) {
              return '密码不能包含空格';
            }
            return true;
          }
        })
        .then(({value}) => {
          // 调用后端删除接口
          axios.post('http://127.0.0.1:8081/sd/user/delete', {
                userId: user.userId,
                password: value
          }
          , {
                headers: {
                  'Content-Type': 'application/x-www-form-urlencoded'
                }
              }
              )
            .then( response => {
              // 检查响应状态码
              if (response.data.code === 200) {
                this.tableData = this.tableData.filter(o => o.userId !== user.userId);
                this.$message.success('用户删除成功！');
              }else {
                console.log("来凝结成功了吗")
                this.$message.error('删除订单失败，请稍后再试。');
              }
            })
            .catch(() => {
              this.$message.error('删除订单失败，请稍后再试。');
            });
        })
        .catch(() => {
          this.$message.info('取消删除操作');
        });
      },

      logout() {
        this.$confirm('你确定要退出登录吗？', '退出确认', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        })
        .then(() => {
          Cookies.remove('userInfo');
          window.location.href = '/page/login.html';
        })
        .catch(() => {
          this.$message.info('已取消退出操作');
        });
      },

      // 分页组件方法
      handleSizeChange(val) {
        this.pageSize = val;
        this.fetchTableData();
      },
      handleCurrentChange(val) {
        this.pageNum = val;
        this.fetchTableData();
      },

      // 添加订单（逻辑占位）
      addUser() {
        // 打开添加订单的弹窗
        this.newUser = {
          userName: '',
          userPwd:'',
          userEmail: '',
          userPhone:'',
        }; // 重置表单数据
        this.addUserDialog = true;
      },

      submitNewUser() {
        if (!this.newUser.userName || !this.newUser.userPwd || !this.newUser.userEmail) {
          this.$message.error('请填写完整信息！');
          return;
        }
        const newUser = {
          userName: this.newUser.userName,
          userEmail: this.newUser.userEmail,
          userPwd:this.newUser.userPwd,
        };
        axios.post('http://127.0.0.1:8081/sd/user/register', newUser)
            .then((response) => {
              // 检查后端返回的业务状态码
              if (response.data && response.data.code === 200) {
                this.$message.success(response.data.message || '用户添加成功！');
                this.fetchTableData();
                this.addUserDialog = false;
              } else {
                // 业务逻辑失败
                this.$message.error(response.data.message || '用户添加失败');
              }
            })
            .catch((error) => {
              console.error('添加订单失败:', error);
              this.$message.error('添加订单失败，请稍后重试。');
            });
      },


      // 清空搜索时立即查询
      handleClear() {
        this.searchKeyword = '';
        this.searchImmediately();
      },


      // 跳转的方法
      goToIndex() {window.location.href = '/index.html';},
      goToRepair() {window.location.href = '/page/repair.html';},
      goToAccess() {window.location.href = '/page/access.html';},
      goToUser() {window.location.href = '/page/user.html';},
      goTosupplier() {window.location.href = '/page/supplier.html';},
    },
  });
