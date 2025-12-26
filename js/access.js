new Vue({
  el: '#app',
  data() {
    return {
      activeIndex: '3-1',      // 当前导航选中的菜单项
      searchKeyword: '',
      tableData: [],         // 表格数据
      loading: false,        // 加载状态
      userId: 1,             // 用户ID
      userRole: 1,           // 用户角色
      pageNum: 1,            // 当前页码
      pageSize: 10,          // 每页显示条数
      sortField: 'partId', // 排序字段
      sortPart: 'asc',     // 排序顺序
      count: 0,              // 总记录数
      addPartDialog: false, // 是否显示添加配件的弹窗
      updatePartDialog: false, // 是否显示修改配件的弹窗
      currentPart: {}, // 当前被选中的配件数据
      newPart: {
        partName: '',
        partPrice:'',
        stockQuantity: '',
        supplierId:''
      },
      searchTimeout: null, // 新增：防抖定时器
    };
  },
  created() {
    this.fetchTableData(); // 初始化获取表格数据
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
      }, 400); // 延迟500ms，避免频繁请求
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
        sortPart: this.sortPart,
      });

      // 使用 Axios 发送请求到后端
        axios.get('http://127.0.0.1:8081/sd/parts/list', {
        params: {
          userId: this.userId,
          userRole: this.userRole,
          searchKeyword: this.searchKeyword,
          pageNum: this.pageNum,
          pageSize: this.pageSize,
          sortField: this.sortField,
          sortPart: this.sortPart,
        }
      })
      .then(response => {
        if (this.userRole !== 1 && this.userRole !== 4) {
          // 如果没有权限（不是1或4），弹出提示框
          const permissionMsg = response.data.msg;
          this.$alert(
              permissionMsg,
              '权限不足',
              {
                confirmButtonText: '确定',
                type: 'warning',
              }
          );
          // 清空表格数据
          this.tableData = [];
          this.count = 0;
          return;
        }


        console.log('后端返回的数据:', response.data);
        // 假设后端返回的数据在 response.data.repairRequest
        const pageResult = response.data.data.pageResult;
        this.tableData =pageResult.map(item => ({
          partId: item.partId,
          partName: item.partName,
          partDescription: item.partDescription,
          partPrice: item.partPrice,
          stockQuantity: item.stockQuantity,
          supplierId: item.supplierId,
          createdAt: item.createdAt,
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

    handleSortChange({ prop, part }) {
      // 传递排序参数到后端
      this.sortField = prop;
      this.sortPart = part === 'ascending' ? 'asc' : 'desc';
      this.fetchTableData();
    },
    //详情展示
    viewPartDetails(part) {
      this.$alert(
        `<h3>订单详情：</h3>
        配件单号：${part.partId} <br>
        配件名称：${part.partName} <br>
        配件描述：${part.partDescription} <br>
        配件价格：${part.partPrice} <br>
        配件数量：${part.stockQuantity} <br>
        供应商id：${part.supplierId} <br>
        创建时间：${part.createdAt}`,
        '配件详情',
        {
          dangerouslyUseHTMLString: true,
          confirmButtonText: '确定'
        }
      );
    },


    // 修改订单
    updatePart(part) {
      // 深拷贝订单数据，确保 part_id 被传递
      this.currentPart = {
        partId: part.partId,
        partName: part.partName ,
        partPrice: part.partPrice,
        stockQuantity: part.stockQuantity,
        supplierId :part.supplierId,
        partDescription:part.partDescription,
      };
      this.updatePartDialog = true; // 打开弹窗
    },

    submitUpdatedPart() {
      // 确保 part_id 存在
      if (!this.currentPart.partId) {
        this.$message.error('配件 ID 缺失，无法提交修改！');
        return;
      }

      axios.post('http://127.0.0.1:8081/sd/parts/updatePart', this.currentPart, {
        headers: {
          'Content-Type': 'application/json',
        },
      }).then((response) => {
            if (response.data.code === 200) {
              this.$message.success('配件修改成功！');
              this.fetchTableData(); // 刷新表格数据
              this.updatePartDialog = false; // 关闭弹窗
            } else {
              this.$message.error(`修改失败：${response.data.msg}`);
            }
          })
          .catch((error) => {
            console.error('修改配件失败:', error);
            this.$message.error(`修改配件失败：${error.response?.data?.message || error.message}`);
          });
    },
    //删除
    deletePart(part) {
      this.$confirm(
        `确认删除订单 ID ${part.partId} 吗？`,
        '删除确认',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )
      .then(() => {
        // 调用后端删除接口
        axios.delete(`http://127.0.0.1:8081/sd/parts/delete/${part.partId}`, {
          withCredentials: true // 若后端 CORS 开了 setAllowCredentials(true)，必须加这行
        })
          .then(() => {
            this.tableData = this.tableData.filter(o => o.partId !== part.partId);
            this.$message.success('订单删除成功！');
          })
          .catch(() => {
            this.$message.error('删除订单失败，请稍后再试。');
          });
      })
      .catch(() => {
        this.$message.info('取消删除操作');
      });
    },
    //退出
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
    addPart() {

      // 检查用户权限
      if (this.userRole !== 1 && this.userRole !== 4) {
        this.$alert(
            '你没有权限添加数据！',
            '权限不足',
            {
              confirmButtonText: '确定',
              type: 'warning',
            }
        );
        return; // 没有权限，直接返回，不打开弹窗
      }

      // 打开添加订单的弹窗
      this.newPart = {
        partName: '',
        partPrice:'',
        stockQuantity: '',
        supplierId:'',
      }; // 重置表单数据
      this.addPartDialog = true;
    },

    submitNewPart() {
      // 提交前再次检查权限（双重保障）
      if (this.userRole !== 1 && this.userRole !== 4) {
        this.$alert(
            '你没有权限添加数据！',
            '权限不足',
            {
              confirmButtonText: '确定',
              type: 'warning',
            }
        );
        this.addPartDialog = false; // 关闭弹窗
        return;
      }

      if (!this.newPart.partName || !this.newPart.partPrice || !this.newPart.stockQuantity || !this.newPart.supplierId) {
        this.$message.error('请填写完整信息！');
        return;
      }
      const newPart = {
        partName: this.newPart.partName,
        partPrice: this.newPart.partPrice,
        stockQuantity:this.newPart.stockQuantity,
        supplierId:this.newPart.supplierId
      };
      axios.post('http://127.0.0.1:8081/sd/parts/addPart', newPart)
          .then((response) => {
            if (response.data.code === 200) {
              this.$message.success('配件添加成功！');
              this.fetchTableData(); // 刷新表格数据
              this.addPartDialog = false; // 关闭弹窗
            } else {
              this.$message.error(`添加失败：${response.data.msg}`);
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
