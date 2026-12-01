/* 面试题库内容：原创整理，样式仅参考博客原型，不包含原文。 */
window.INTERVIEW_POSTS = [
  {
    id: 'hashmap-load-factor',
    title: 'HashMap 负载因子为什么默认是 0.75？',
    category: 'Java',
    date: '2026-12-01',
    time: '21:20',
    read: 6,
    hot: true,
    tags: ['HashMap', '负载因子', '扩容'],
    summary: '本质上是在「哈希冲突概率」和「数组空间开销」之间取折中。0.75 不是数学最优，而是工程上足够好的经验值。',
    sections: [
      { h: '先给结论', html: '<p>负载因子越大，数组越满，冲突越多，链表/红黑树越长，查找越慢；负载因子越小，数组越空，冲突少，但浪费内存且扩容更频繁。0.75 是兼顾时间与空间的默认值。</p>' },
      { h: '扩容什么时候发生', html: '<p>JDK 8 中阈值是 <code>capacity * loadFactor</code>。默认初始容量 16，阈值 12，当插入后元素个数超过 12 就触发 <code>resize()</code>，容量翻倍到 32，阈值变为 24。</p><p>注意判断的是「超过阈值」而不是「达到阈值」，而且首次 <code>put</code> 时才会真正分配数组。</p>' },
      { h: '为什么不是 1 或 0.5', html: '<ul><li>设为 1：数组接近满时才扩容，冲突概率显著上升。根据泊松分布，负载因子 0.75 时同一个桶链表长度达到 8 的概率已经非常低，这也是树化阈值定为 8 的前提之一。</li><li>设为 0.5：冲突更少，但容量只用到一半，扩容次数几乎翻倍，内存和搬移成本都上升。</li><li>0.75：冲突率仍可控，空间利用率也还可以，是长期实践形成的折中。</li></ul>' },
      { h: '面试延伸', html: '<p>可以顺带说 JDK 8 的改进：桶内链表长度 ≥ 8 且数组容量 ≥ 64 才树化，否则先扩容；树节点数 ≤ 6 会退化成链表。树化和退化阈值不同，是为了避免在临界点附近反复抖动。</p>' }
    ]
  },
  {
    id: 'chmdb-jdk8',
    title: 'ConcurrentHashMap 在 JDK 8 里怎么做到高并发？',
    category: '并发',
    date: '2026-12-01',
    time: '21:15',
    read: 8,
    hot: true,
    tags: ['ConcurrentHashMap', 'CAS', 'synchronized'],
    summary: 'JDK 8 抛弃了 Segment 分段锁，改成「数组 + 链表/红黑树 + CAS + synchronized 锁桶头」的细粒度方案。',
    sections: [
      { h: '结构变化', html: '<p>JDK 7 用 Segment 数组，每个 Segment 是一把锁，并发度等于 Segment 数。JDK 8 改成和 HashMap 类似的 <code>Node[]</code>，锁的粒度细化到单个桶的首节点，不同桶可以并发写。</p>' },
      { h: 'put 的核心路径', html: '<ul><li>桶为空：用 CAS 把新节点写入数组位置，失败则重试。</li><li>桶不为空：只 <code>synchronized</code> 锁住首节点，再遍历链表或红黑树插入/覆盖。</li><li>扩容时：多个线程可以协助迁移，通过 <code>ForwardingNode</code> 标记已迁移的桶，写线程遇到它会先帮忙扩容。</li></ul>' },
      { h: '为什么 get 不需要加锁', html: '<p><code>Node.val</code> 和 <code>Node.next</code> 都用 <code>volatile</code> 修饰，保证了可见性。读操作遍历链表时即使正在扩容或插入，也能读到一致的可发布状态，因此 <code>get</code> 是无锁的。</p>' },
      { h: '易错点', html: '<p>不要说「ConcurrentHashMap 完全无锁」：写冲突时仍然用 <code>synchronized</code>，只是锁粒度很小。另外它的 <code>size()</code> 是并发下的估算值，需要强一致计数应使用 <code>LongAdder</code> 思路或额外维护。</p>' }
    ]
  },
  {
    id: 'synchronized-upgrade',
    title: 'synchronized 锁升级到底发生了什么？',
    category: '并发',
    date: '2026-12-01',
    time: '21:05',
    read: 7,
    hot: false,
    tags: ['synchronized', '偏向锁', '轻量级锁'],
    summary: '锁升级是 JVM 在无竞争、轻度竞争、激烈竞争三种场景下的渐进优化：偏向锁 → 轻量级锁 → 重量级锁。',
    sections: [
      { h: '为什么要有升级', html: '<p>早期 <code>synchronized</code> 直接对应操作系统互斥量，即使没有竞争也要陷入内核态。JVM 后来发现大多数锁在整个生命周期内只被一个线程持有，或者交替持有，于是加了偏向和自旋优化。</p>' },
      { h: '三个阶段', html: '<ul><li><strong>偏向锁</strong>：对象头 Mark Word 记录偏向线程 ID，同一个线程再次进入只需一次 CAS，甚至无需 CAS。出现第二个线程竞争时撤销偏向。</li><li><strong>轻量级锁</strong>：栈帧中建立锁记录，用 CAS 把 Mark Word 替换成指向锁记录的指针。失败说明有竞争，先自旋等待。</li><li><strong>重量级锁</strong>：自旋超过阈值或等待线程多，升级为 Monitor，未抢到锁的线程阻塞挂起，发生内核态切换。</li></ul>' },
      { h: '面试延伸', html: '<p>锁升级一般是单向的，降级极少见。JDK 15 开始默认关闭偏向锁，因为在现代多核和大量异步任务场景下，撤销偏向的代价往往超过收益。回答时补一句这个演进，会比背「三种锁」更有说服力。</p>' }
    ]
  },
  {
    id: 'gc-roots',
    title: 'JVM 如何判断对象可回收？GC Roots 有哪些？',
    category: 'JVM',
    date: '2026-12-01',
    time: '20:55',
    read: 6,
    hot: true,
    tags: ['GC', '可达性分析', 'JVM'],
    summary: '主流 JVM 用可达性分析而不是引用计数：从 GC Roots 出发沿引用链走，走不到的对象就是可回收候选。',
    sections: [
      { h: '为什么不用引用计数', html: '<p>引用计数无法解决循环引用，且每次增减引用都要额外操作。<code>A.obj = B; B.obj = A;</code> 之后即使外部都不可达，计数也不为零。因此 HotSpot 使用可达性分析。</p>' },
      { h: 'GC Roots 包括什么', html: '<ul><li>虚拟机栈中局部变量表引用的对象（正在执行方法的参数、局部变量）。</li><li>方法区中类静态属性引用的对象。</li><li>方法区中常量引用的对象，例如字符串常量池里的引用。</li><li>本地方法栈中 JNI 引用的对象。</li><li>所有活跃线程、系统类加载器、JVM 内部持引用的对象。</li></ul>' },
      { h: '两次标记才真正回收', html: '<p>不可达对象第一次标记后，会判断是否需要执行 <code>finalize()</code>。如果覆盖过且未执行过，会被放入 F-Queue 由低优先级线程触发。之后再做一次小型可达性分析，仍不可达才真正回收。<code>finalize()</code> 不保证执行顺序和及时性，不建议用来释放资源。</p>' }
    ]
  },
  {
    id: 'mysql-index-invalid',
    title: 'MySQL 索引为什么突然失效？',
    category: '数据库',
    date: '2026-12-01',
    time: '20:45',
    read: 9,
    hot: true,
    tags: ['MySQL', '索引', '执行计划'],
    summary: '大多数「索引失效」其实是优化器判断全表扫描更便宜，或者是写法破坏了索引的有序性。先 EXPLAIN，再谈原因。',
    sections: [
      { h: '常见写法问题', html: '<ul><li>联合索引不满足最左前缀：<code>(a,b,c)</code> 能用于 <code>a</code>、<code>a,b</code>，但直接用 <code>b</code> 用不上。</li><li>索引列上做函数、运算、隐式类型转换，例如 <code>DATE(create_time) = ?</code> 或字符串列传数字。</li><li><code>LIKE \'%abc\'</code> 前导通配符无法利用 B+ 树有序性；<code>\'abc%\'</code> 可以。</li><li><code>OR</code> 两侧有列未建索引时，可能导致整个条件不走索引。</li></ul>' },
      { h: '优化器的成本判断', html: '<p>即使写法「看起来正确」，如果预计命中的行数比例很高（比如状态字段只有两个值），优化器也可能选择全表扫描，因为回表代价大于顺序扫描。范围条件右侧的列通常也无法继续用联合索引精确定位。</p>' },
      { h: '排查顺序', html: '<pre><code>EXPLAIN SELECT * FROM orders\nWHERE user_id = 42 AND status = 1;</code></pre><p>重点看 <code>type</code>（是否 ref/range）、<code>key</code>（实际用了哪个索引）、<code>rows</code>（预估扫描行数）、<code>Extra</code>（是否 Using filesort / Using temporary）。不要凭感觉猜。</p>' },
      { h: '面试加分项', html: '<p>补充覆盖索引：如果查询列都在索引里，可以避免回表，优化器更愿意走索引。这是解决「优化器不选索引」的常用手段，比强行 <code>FORCE INDEX</code> 更稳。</p>' }
    ]
  },
  {
    id: 'innodb-mvcc',
    title: 'MVCC 在 InnoDB 里是怎么实现的？',
    category: '数据库',
    date: '2026-11-28',
    time: '21:10',
    read: 8,
    hot: false,
    tags: ['MVCC', '事务', 'ReadView'],
    summary: 'MVCC = 隐藏列 + undo log 版本链 + ReadView。不同隔离级别的差异，本质是 ReadView 生成时机不同。',
    sections: [
      { h: '三个组成部分', html: '<ul><li>每行隐藏列：<code>DB_TRX_ID</code>（最后修改事务 ID）、<code>DB_ROLL_PTR</code>（回滚指针）。</li><li>undo log：每次修改把旧版本串成一条版本链。</li><li>ReadView：快照读时生成的可见性判断规则，包含当前活跃事务列表。</li></ul>' },
      { h: '怎么判断可见性', html: '<p>拿版本链上某条记录的 <code>TRX_ID</code> 和 ReadView 比较：小于最小活跃 ID 则可见；大于等于最大 ID 则不可见；落在中间时看它是否在活跃列表里——在则不可见，不在则可见。不可见就沿 <code>ROLL_PTR</code> 找上一个版本。</p>' },
      { h: 'RC 和 RR 的区别', html: '<p><strong>读已提交</strong>：每条 SELECT 语句都生成新的 ReadView，所以能看到别人刚提交的数据，可能出现不可重复读。<br><strong>可重复读</strong>：事务第一次快照读时生成 ReadView，后续复用，所以同一事务内多次读取结果一致。</p>' },
      { h: '别忽略当前读', html: '<p><code>SELECT ... FOR UPDATE</code>、<code>UPDATE</code>、<code>INSERT</code> 属于当前读，不走 MVCC 快照，而是读取最新版本并加锁。RR 下幻读主要靠 next-key lock 解决，不是单靠 MVCC。</p>' }
    ]
  },
  {
    id: 'redis-cache-problems',
    title: 'Redis 缓存穿透、击穿、雪崩怎么区分？',
    category: '缓存',
    date: '2026-11-28',
    time: '20:50',
    read: 7,
    hot: true,
    tags: ['Redis', '缓存', '高并发'],
    summary: '穿透是查不存在的数据，击穿是热点 key 过期，雪崩是大量 key 同时过期或缓存整体挂掉。场景不同，解法不同。',
    sections: [
      { h: '穿透：数据根本不存在', html: '<p>请求一个数据库和缓存里都没有的 key，每次都穿透到 DB。常见解法：接口层参数校验、布隆过滤器提前拦截、对空结果也做短 TTL 缓存。布隆过滤器有误判率，但不会漏判「一定不存在」。</p>' },
      { h: '击穿：单个热点突然失效', html: '<p>一个访问量极高的 key 到期，瞬间大量请求打到 DB。解法：热点 key 不设过期时间或设逻辑过期（value 里带过期时间，由后台线程续期）；或者用互斥锁，只放一个线程回源，其余线程等待后读缓存。</p>' },
      { h: '雪崩：大面积同时失效', html: '<p>大量 key 在同一时刻过期，或缓存服务不可用。解法：过期时间加随机抖动，避免集中到期；多级缓存；服务熔断和限流；Redis 集群高可用。注意雪崩不是靠单个互斥锁能解决的。</p>' },
      { h: '回答模板', html: '<p>先定义现象 → 再说为什么 DB 扛不住 → 最后给 2~3 个有取舍的方案。面试官想听的是你能否区分场景，而不是背一串名词。</p>' }
    ]
  },
  {
    id: 'tcp-handshake',
    title: 'TCP 为什么是三次握手、四次挥手？',
    category: '网络',
    date: '2026-11-28',
    time: '20:40',
    read: 7,
    hot: true,
    tags: ['TCP', '三次握手', 'TIME_WAIT'],
    summary: '三次握手是为了双方确认彼此的发送和接收能力都正常；四次挥手是因为 TCP 是全双工的，两个方向要分别关闭。',
    sections: [
      { h: '三次握手做了什么', html: '<p>客户端发 SYN（seq=x）→ 服务端回 SYN+ACK（seq=y, ack=x+1）→ 客户端回 ACK（ack=y+1）。第三次 ACK 的作用是让服务端确认「客户端收到了自己的 SYN+ACK」，双方都确认了收发能力。</p>' },
      { h: '为什么不是两次', html: '<p>两次握手下，服务端发出 SYN+ACK 就认为连接建立，但如果这个包丢失，客户端根本不知道连接存在，服务端却已经分配资源等待，造成资源浪费。另外历史重复 SYN 到达时，两次握手会错误建立连接。</p>' },
      { h: '为什么挥手要四次', html: '<p>关闭连接时，一方发 FIN 只表示「我这侧不再发数据」，对方可能还有数据要发。所以服务端先回 ACK，等自己数据发完再发 FIN，形成四个包。TCP 是全双工，这是本质原因。</p>' },
      { h: 'TIME_WAIT 为什么是 2MSL', html: '<p>主动关闭方发完最后一个 ACK 后进入 TIME_WAIT，等待 2MSL：一是确保最后一个 ACK 能到达对端（丢失可重传），二是让本次连接产生的重复报文在网络中消散，避免污染新连接。高并发短连接场景下 TIME_WAIT 过多是常见问题。</p>' }
    ]
  },
  {
    id: 'http-cache',
    title: 'HTTP 强缓存和协商缓存的区别是什么？',
    category: '网络',
    date: '2026-11-28',
    time: '20:30',
    read: 6,
    hot: false,
    tags: ['HTTP', '缓存', '304'],
    summary: '强缓存不请求服务器，协商缓存要问服务器但只返回 304。两者配合，目标是「能不用请求就不用，必须确认时少传数据」。',
    sections: [
      { h: '强缓存', html: '<p>由 <code>Cache-Control: max-age=3600</code> 或 <code>Expires</code> 控制。命中时浏览器直接使用本地副本，状态码仍是 200（from disk/memory cache），不发网络请求。HTTP/1.1 优先看 <code>Cache-Control</code>，<code>Expires</code> 是绝对时间，受本地时钟影响。</p>' },
      { h: '协商缓存', html: '<p>强缓存失效后，浏览器带 <code>If-None-Match</code>（对应 <code>ETag</code>）或 <code>If-Modified-Since</code>（对应 <code>Last-Modified</code>）发起请求。资源未变则服务器返回 304，不带响应体；变了才返回 200 和新内容。<code>ETag</code> 优先级更高，能识别秒级内的变化。</p>' },
      { h: '几个容易混的指令', html: '<ul><li><code>no-cache</code>：不是「不缓存」，而是每次使用前必须向服务器验证。</li><li><code>no-store</code>：真正的不允许缓存。</li><li><code>must-revalidate</code>：缓存过期后必须验证，验证失败不能直接用旧副本。</li></ul>' },
      { h: '实践建议', html: '<p>带内容哈希的静态资源设长期强缓存，HTML 入口文件设 <code>no-cache</code>，这样发布新版本时 HTML 能立刻更新，引用新的哈希文件名。</p>' }
    ]
  },
  {
    id: 'virtual-memory',
    title: '虚拟内存解决了什么问题？',
    category: '操作系统',
    date: '2026-11-28',
    time: '20:20',
    read: 7,
    hot: false,
    tags: ['虚拟内存', '页表', '缺页中断'],
    summary: '虚拟内存给每个进程「独占连续大内存」的错觉，同时通过按需调页和置换，让物理内存不够时程序仍可运行。',
    sections: [
      { h: '三个核心作用', html: '<ul><li>隔离与保护：每个进程有自己的虚拟地址空间，不能直接访问别的进程。</li><li>简化编程：程序看到连续地址，不必关心物理内存是否碎片化。</li><li>按需调页：只把用到的页装入物理内存，配合置换让用户感觉可用内存比实际大。</li></ul>' },
      { h: '地址怎么转换', html: '<p>CPU 产生虚拟地址 → MMU 查页表得到物理页框号 → 拼接页内偏移得到物理地址。页表项里有有效位、权限位、脏位等。<code>TLB</code> 缓存近期页表项，避免每次访存都多一次内存访问。</p>' },
      { h: '缺页中断流程', html: '<p>访问页面的有效位为 0 时触发缺页中断：操作系统检查地址合法性 → 分配物理页框 → 从磁盘读入页面 → 更新页表 → 重新执行那条指令。如果页框不足，要先按 LRU、Clock 等算法换出一页。</p>' },
      { h: '抖动问题', html: '<p>如果频繁换入换出，CPU 大部分时间在等磁盘 IO，这就是抖动。控制方法是给进程分配足够的工作集、降低并发度，或者优化程序的局部性。</p>' }
    ]
  },
  {
    id: 'process-thread-coroutine',
    title: '进程、线程、协程的区别是什么？',
    category: '操作系统',
    date: '2026-11-28',
    time: '20:10',
    read: 6,
    hot: true,
    tags: ['进程', '线程', '协程'],
    summary: '进程是资源分配单位，线程是 CPU 调度单位，协程是用户态的更轻量执行单元。关键差异在「谁拥有资源」和「谁来调度」。',
    sections: [
      { h: '三者的定位', html: '<ul><li><strong>进程</strong>：拥有独立的地址空间、文件描述符等资源，切换成本最高。</li><li><strong>线程</strong>：属于进程，共享堆、方法区、打开文件，私有栈和寄存器上下文，是调度的基本单位。</li><li><strong>协程</strong>：用户态调度，不进入内核，切换由程序或运行时控制，栈可以很小。</li></ul>' },
      { h: '为什么协程更轻', html: '<p>线程切换要陷入内核，保存/恢复寄存器、更新调度数据结构，可能伴随 TLB 刷新。协程切换只是保存少量上下文（比如栈指针和程序计数器），完全在用户态完成，也没有内核态/用户态切换开销。</p>' },
      { h: '但协程不是银弹', html: '<p>协程通常是协作式的，遇到阻塞式系统调用会卡住整个线程，所以运行时要用非阻塞 IO 或在遇到阻塞时切换。另外协程不适合 CPU 密集任务，因为用户态调度无法利用多核并行，需要配合多线程。</p>' },
      { h: '面试延伸', html: '<p>可以联系 Java 虚拟线程：它把大量虚拟线程复用在少量平台线程上，遇到阻塞操作时由运行时挂起并切换，从而用同步写法获得接近异步的吞吐量。</p>' }
    ]
  },
  {
    id: 'top-k',
    title: '海量数据里找 Top K，你会怎么做？',
    category: '算法',
    date: '2026-11-28',
    time: '20:00',
    read: 7,
    hot: false,
    tags: ['TopK', '堆', '快速选择'],
    summary: '看 K 的大小和内存限制：K 小用大小为 K 的小根堆，K 大用快速选择，数据放不下就分治 + 归并。',
    sections: [
      { h: 'K 很小：小根堆', html: '<p>维护一个大小为 K 的最小堆。遍历元素，比堆顶大就替换堆顶并下沉。时间复杂度 <code>O(n log K)</code>，空间 <code>O(K)</code>。适合「从 1 亿个数里找前 100」这类场景。</p>' },
      { h: 'K 较大：快速选择', html: '<p>借用快排的 partition：随机选基准，把大于基准的放左边。如果左边正好有 K 个元素，基准就是第 K 大的分界线；否则递归对应一侧。平均 <code>O(n)</code>，最坏 <code>O(n²)</code>，随机化基准可以避免退化。</p>' },
      { h: '数据放不进内存', html: '<p>先分片：按哈希或范围把数据写到多个文件，每个文件分别求 Top K，再把所有候选汇总求最终 Top K。也可以用外部排序后取前 K 个。核心是「局部 Top K 的并集一定包含全局 Top K」。</p>' },
      { h: '回答时别漏的点', html: '<p>先问清数据规模、K 的大小、是否允许近似、内存限制，再给方案。流式数据场景下还能用 Lossy Counting 等近似算法换吞吐量。</p>' }
    ]
  },
  {
    id: 'short-link-system',
    title: '如何设计一个短链接系统？',
    category: '系统设计',
    date: '2026-11-28',
    time: '19:50',
    read: 9,
    hot: true,
    tags: ['系统设计', '短链接', '高并发'],
    summary: '拆成「生成」和「跳转」两条链路：生成侧保证短码唯一且不可猜，跳转侧重点是缓存、301/302 选择和计数异步化。',
    sections: [
      { h: '短码怎么生成', html: '<p>常见做法：对长链接做哈希（如 CRC32/MurmurHash）后转 Base62，取前 6~8 位；冲突时用二次探测或追加序号。也可以用发号器生成自增 ID 再 Base62，优点是天然不冲突、短码长度稳定，缺点是连续可枚举，需要加盐或混淆。</p>' },
      { h: '301 还是 302', html: '<ul><li>301 永久重定向：浏览器会缓存，减少请求，但不利于后续修改目标链接，也不方便统计每次点击。</li><li>302 临时重定向：每次都访问短链服务，便于统计和动态调整，但压力更大。</li></ul><p>需要精确点击统计或可能改目标地址时选 302；纯静态跳转且追求性能可选 301。</p>' },
      { h: '读多写少的优化', html: '<p>跳转链路加多级缓存：浏览器缓存 + CDN + Redis。热点短码几乎不查 DB。数据库按短码分库分表，短码本身做分片键。点击计数先写消息队列，再异步批量落库，避免成为写瓶颈。</p>' },
      { h: '安全和边界', html: '<p>短码要防枚举（避免泄露业务链接）、防刷（限流）、防被用于钓鱼（可加访问密码或过期时间）。还要考虑长链接已失效时的兜底页。</p>' }
    ]
  },
  {
    id: 'idempotency',
    title: '接口幂等性有哪些落地方案？',
    category: '系统设计',
    date: '2026-11-28',
    time: '19:40',
    read: 7,
    hot: false,
    tags: ['幂等', '分布式', '接口设计'],
    summary: '幂等的目标是「同一请求执行多次，效果和执行一次相同」。先区分天然幂等的方法，再给非幂等操作加唯一标识和状态约束。',
    sections: [
      { h: '哪些天然幂等', html: '<p>HTTP 语义里 <code>GET</code>、<code>PUT</code>、<code>DELETE</code> 是幂等的，<code>POST</code> 通常不是。但实际业务里 <code>DELETE</code> 重复调用返回 404，用户看来也可能是异常，所以返回结构也要设计成可重复消费。</p>' },
      { h: '唯一请求号 + 去重表', html: '<p>客户端生成全局唯一的 <code>requestId</code>，服务端用唯一索引保证同一 <code>requestId</code> 只处理一次。处理成功后把结果也存下来，重复请求直接返回首次结果，而不是简单报错。</p>' },
      { h: '数据库状态机', html: '<p>用带条件的更新代替无条件更新：<code>UPDATE order SET status = 2 WHERE id = ? AND status = 1</code>。只有状态符合预期才生效，重复请求影响行数为 0。配合唯一索引（如订单号）可以挡住重复创建。</p>' },
      { h: '常见误区', html: '<p>分布式锁只能减少并发冲突，不能单独保证幂等：锁过期后重复请求仍可能进来。Token 机制也需要配合服务端校验和结果缓存，否则只是防重提交，不是完整幂等。</p>' }
    ]
  },
  {
    id: 'slow-api-debug',
    title: '线上接口突然变慢，你的排查路径是什么？',
    category: '行为面',
    date: '2026-11-28',
    time: '19:30',
    read: 8,
    hot: true,
    tags: ['排障', '线上问题', 'STAR'],
    summary: '先界定影响面和变化点，再看链路指标，最后才定位代码。回答时体现「先止血、再定位、后复盘」的工程意识。',
    sections: [
      { h: '第一步：止血和界定范围', html: '<p>先看监控：是所有接口都慢还是单个接口？是否只影响特定地域/机型？错误率和 QPS 有没有变化？如果是发布后出现的，优先回滚或切流，而不是在现场慢慢查。</p>' },
      { h: '第二步：沿链路看指标', html: '<ul><li>网关/Nginx：RT、连接数、限流是否触发。</li><li>应用：CPU、GC 暂停、线程池队列、慢日志、堆栈采样。</li><li>依赖：DB 慢查询、连接池等待、Redis 响应耗时、下游 RPC 超时。</li></ul><p>重点找「哪个环节耗时最长」和「什么时候开始变化的」，而不是平均耗时。</p>' },
      { h: '第三步：形成假设并验证', html: '<p>比如发现 DB 连接池等待时间飙升，继续看是否新代码漏关连接、是否慢查询增多、是否流量上涨。用日志和复现实验验证假设，一次只改一个变量。</p>' },
      { h: '怎么讲给面试官', html: '<p>用 STAR：背景（什么服务、什么量级）→ 任务（你负责定位）→ 行动（上面这套路径）→ 结果（恢复到多少、加了什么监控）。最后一定会问「怎么防止再次发生」，准备好说加慢查询告警、压测、灰度发布和回滚预案。</p>' }
    ]
  },
  {
    id: 'hashmap-implementation',
    title: 'HashMap 的底层实现原理是什么？JDK 7 和 JDK 8 有什么区别？',
    category: '集合',
    date: '2026-12-01',
    time: '22:10',
    read: 9,
    hot: true,
    tags: ['HashMap', '集合', 'JDK8'],
    summary: 'JDK 8 是数组 + 链表 + 红黑树，JDK 7 只有数组 + 链表。核心变化是冲突链过长会树化、头插改尾插、扩容迁移不再全量重算 hash。',
    sections: [
      { h: '30 秒速答（先背这段）', html: '<p>HashMap 用 <code>Node[] table</code> 存键值对：先对 key 求 hash，用 <code>(n - 1) &amp; hash</code> 定位桶；不同 key 落到同一个桶就叫哈希冲突，JDK 7 用链表拉链法解决，JDK 8 在链表过长且容量够大时转成红黑树。</p><p>JDK 7 → JDK 8 三个关键变化：① 结构从「数组 + 链表」变成「数组 + 链表 + 红黑树」；② 插入从「头插法」改成「尾插法」，消除了并发扩容时的环形链表死循环；③ 扩容迁移用 <code>hash &amp; oldCap</code> 判断新位置，不用每个元素重算 hash。</p>' },
      { h: '为什么这么设计', html: '<ul><li><strong>数组负责定位</strong>：容量是 2 的幂，<code>(n - 1) &amp; hash</code> 等价于取模但更快，所以 get/put 平均 O(1)。</li><li><strong>链表负责冲突</strong>：拉链法实现简单、删除方便；但极端冲突时链表退化成 O(n)。</li><li><strong>红黑树兜底</strong>：链表长度 ≥ 8 且数组容量 ≥ 64 才树化，把最坏查询从 O(n) 压到 O(log n)；容量小于 64 时先扩容，小表树化不划算。</li><li><strong>扩容摊还</strong>：超过阈值 <code>capacity × loadFactor</code> 就扩容为 2 倍；单次扩容要搬元素，但多次插入的均摊成本仍是 O(1)。</li></ul>' },
      { h: '必须背下来的三个流程', html: '<p><strong>put 六步</strong>：数组为空先 resize 初始化 → 算 hash 和下标 → 桶为空直接插入 → key 相同覆盖 value → 桶里是树就走树插入、是链表就尾插 → 插入后检查树化和扩容。</p><p><strong>树化条件</strong>：链表长度 ≥ <code>TREEIFY_THRESHOLD(8)</code> 且 <code>table.length ≥ MIN_TREEIFY_CAPACITY(64)</code>；容量不够时调用 <code>resize()</code> 而不是树化。退化阈值是 <code>UNTREEIFY_THRESHOLD(6)</code>，节点数 ≤ 6 才变回链表，两个阈值不同是为了避免在临界点反复抖动。</p><p><strong>扩容迁移</strong>：JDK 8 用 <code>(e.hash &amp; oldCap) == 0</code> 判断——结果为 0 留在原下标 j，否则移到 <code>j + oldCap</code>；迁移时保持链表原有顺序，所以不怕 JDK 7 那种头插反转导致的死链。</p>' },
      { h: '场景与取舍', html: '<p>默认初始容量 16、负载因子 0.75，阈值 12，插入第 13 个元素时扩容。官方 Javadoc 明确说 0.75 是时间与空间的折中：调大省内存但查找变慢，调小冲突少但扩容更频繁。</p><p>如果预先知道元素规模，建议在构造时给足容量，按 <code>expectedSize / 0.75 + 1</code> 估算，减少扩容次数。但别把初始容量设得远大于实际需要，官方 Javadoc 提醒：遍历成本约等于「桶数 + 元素数」，容量过大会拖慢迭代。</p><p>HashMap 不是线程安全的。官方 Javadoc 说多线程至少一个线程结构性修改时必须外部同步；面试里首选回答是用 <code>ConcurrentHashMap</code>，而不是 <code>Hashtable</code> 或 <code>Collections.synchronizedMap</code>。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么容量必须是 2 的幂？</strong> 因为 <code>(n - 1) &amp; hash</code> 等价于 <code>hash % n</code>，位运算更快；构造时传入 10，实际容量会被向上取到 16。</li><li><strong>为什么链表到 8 不一定转树？</strong> 还要看数组容量是否 ≥ 64，源码 <code>treeifyBin()</code> 里容量不够会先 <code>resize()</code>。</li><li><strong>为什么 JDK 8 修好了死循环还不线程安全？</strong> 尾插法只消除了环形链表，数据覆盖、size 计数错误、可见性问题依然存在。</li><li><strong>为什么退化阈值是 6 而不是 8？</strong> 留一个缓冲区，避免删除/插入在 8 附近来回触发树化和退化。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「链表长度到 8 就转红黑树」——漏了容量 ≥ 64，是常见扣分点。</li><li>说「JDK 8 的 HashMap 线程安全」——错的，只是修了死循环。</li><li>说「new HashMap(10) 容量就是 10」——实际是 16，容量总是 2 的幂。</li><li>说「HashMap 不允许 null key」——反了，HashMap 允许一个 null key 和多个 null value；ConcurrentHashMap 才不允许 null。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java面试必问2：HashMap 底层原理详解：从数组到红黑树的进化', url: 'https://devpress.csdn.net/v1/article/detail/159941031', note: '公开面经/题集，含面试官原话「说说 HashMap 的底层实现？」；仅用于确认题目真实存在与高频追问' },
      { title: '哈希表面试题总结：哈希冲突、扩容与 Java HashMap', url: 'https://www.javaguide.cn/cs-basics/data-structure/hash-table.html', note: '公开面试题总结，确认该题及扩容、树化等追问常见' },
      { title: 'HashMap (JDK 8 / 21) 面试核心', url: 'https://developer.aliyun.com/article/1712658', note: '公开高频考点清单，确认 JDK7/8 差异属于常见追问' }
    ],
    refs: [
      { title: 'HashMap (Java Platform SE 8) - Oracle Java SE 8 API 文档', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/HashMap.html', supports: '默认容量 16、默认负载因子 0.75、超过 capacity × loadFactor 时 rehash 且桶数约翻倍、非线程安全、迭代成本为 capacity + size' },
      { title: 'OpenJDK 8u HashMap.java 源码', url: 'https://raw.githubusercontent.com/openjdk/jdk8u/master/jdk/src/share/classes/java/util/HashMap.java', supports: 'TREEIFY_THRESHOLD=8、UNTREEIFY_THRESHOLD=6、MIN_TREEIFY_CAPACITY=64；treeifyBin 在容量小于 64 时先 resize；扩容时按 hash & oldCap 决定留在 j 或移到 j + oldCap，并保留链表顺序' },
      { title: 'OpenJDK 7u HashMap.java 源码', url: 'https://raw.githubusercontent.com/openjdk/jdk7u/master/jdk/src/share/classes/java/util/HashMap.java', supports: 'transfer() 用 e.next = newTable[i]; newTable[i] = e 的头插法迁移，链表顺序会反转；hash() 注释说明 null key 固定映射到下标 0' },
      { title: 'ConcurrentHashMap (Java Platform SE 8) - Oracle Java SE 8 API 文档', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/ConcurrentHashMap.html', supports: '明确不允许 null 作为 key 或 value；所有操作线程安全，但检索不需要加锁' }
    ]
  },
  {
    id: 'list-vs-set',
    title: 'List 和 Set 有什么区别？',
    category: '集合',
    date: '2026-12-01',
    time: '22:24',
    read: 5,
    hot: true,
    tags: ['List', 'Set', 'Collection'],
    summary: 'List 是有序可重复的序列，能按下标访问；Set 是不重复元素的集合，最多一个 null，核心语义是唯一性。',
    sections: [
      { h: '30 秒速答', html: '<p>List 和 Set 都继承 <code>Collection</code>，但语义不同：<strong>List 是有序、可重复的序列</strong>，能按整数下标访问，适合「第几个」；<strong>Set 是不含重复元素的集合</strong>，最多一个 null，没有下标，适合「有没有、去重」。</p><p>常见实现：List 有 ArrayList、LinkedList、Vector；Set 有 HashSet、LinkedHashSet、TreeSet。</p>' },
      { h: '为什么这么分', html: '<p>官方 List 接口文档把它定义为 ordered collection，也叫 sequence，用户可以精确控制元素插入位置，并按 integer index 访问，且「Unlike sets, lists typically allow duplicate elements」。</p><p>官方 Set 接口文档说它「contains no duplicate elements」，形式化表述是不存在 <code>e1.equals(e2)</code> 的一对元素，且「at most one null element」，建模的是数学集合抽象。</p>' },
      { h: '场景与取舍', html: '<ul><li>需要保留插入/访问顺序、允许重复、按下标取值 → List。读多写少选 ArrayList，频繁头尾增删或要当队列用选 LinkedList。</li><li>需要去重、判断元素是否存在 → Set。只求快选 HashSet；要插入顺序选 LinkedHashSet；要按自然顺序或 Comparator 排序选 TreeSet。</li><li>Set 的「无序」是接口默认语义，不代表所有实现都无序；LinkedHashSet 和 TreeSet 有自己的顺序保证。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>List 和 Set 都允许 null 吗？</strong> 看实现：ArrayList/LinkedList 允许；HashSet 允许一个 null；TreeSet 在自然排序下不允许 null，add 会抛 NullPointerException。</li><li><strong>Set 真的没有顺序吗？</strong> Set 接口不保证顺序，但 LinkedHashSet 维护插入顺序，TreeSet 维护排序顺序。</li><li><strong>什么时候用 List 去重？</strong> 需要保留重复元素的首次出现顺序时，可以用 LinkedHashSet 兼顾去重与顺序。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 List 的「有序」理解成「按大小排序」——它只是 sequence，保留位置顺序，不代表 sorted。</li><li>说 Set 一定无序——LinkedHashSet、TreeSet 是有序实现。</li><li>说 Set 完全不能放 null——HashSet 允许一个 null。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java集合常见面试题总结(上)', url: 'https://javaguide.cn/java/collection/java-collection-questions-01.html', note: '公开题集，含「说说 List, Set, Queue, Map 四者的区别?」' },
      { title: 'Java 集合高频面试题', url: 'https://gitcode.csdn.net/6a2670d1662f9a54cb7b4346.html', note: '公开集合题清单，含 List/Set 分类区别' },
      { title: '集合类在 Java 面试题中的常见考点', url: 'https://bbs.huaweicloud.com/blogs/451790', note: '公开面经考点，确认 List/Set 区别为常见题' }
    ],
    refs: [
      { title: 'List (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/List.html', supports: 'List 是 ordered collection / sequence，允许按 index 访问，允许重复元素' },
      { title: 'Set (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/Set.html', supports: 'Set 不含重复元素，最多一个 null，iterator 不保证顺序' },
      { title: 'Collection (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/Collection.html', supports: 'Collection 是集合层级根接口，代表一组元素；部分实现允许重复，部分不允许' },
      { title: 'LinkedHashSet (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/LinkedHashSet.html', supports: '维护贯穿所有条目的双向链表，迭代顺序为插入顺序；允许 null' },
      { title: 'TreeSet (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/TreeSet.html', supports: '按自然排序或 Comparator 排序；自然排序下元素为 null 时 add 抛 NullPointerException' }
    ]
  },
  {
    id: 'arraylist-vs-linkedlist',
    title: 'ArrayList 和 LinkedList 的区别？',
    category: '集合',
    date: '2026-12-01',
    time: '22:23',
    read: 7,
    hot: true,
    tags: ['ArrayList', 'LinkedList', 'List'],
    summary: '底层一个动态数组、一个双向链表。ArrayList 随机访问 O(1) 且内存紧凑；LinkedList 头尾增删 O(1) 但按 index 访问要遍历。',
    sections: [
      { h: '30 秒速答', html: '<p>ArrayList 底层是可扩容数组，按 index 随机访问 O(1)，内存连续紧凑，中间插入删除要搬元素 O(n)，实现了 <code>RandomAccess</code>。</p><p>LinkedList 底层是双向链表，节点带前后指针，按 index 访问要从头或尾遍历 O(n)，头尾增删 O(1)，还实现了 <code>Deque</code>，可以当队列/双端队列用。两者都不是线程安全的。</p>' },
      { h: '为什么结构决定性能', html: '<p>官方 ArrayList 文档说它实现了所有可选 List 操作、允许 null，<code>size/get/set/iterator</code> 是常数时间，<code>add</code> 是摊还常数时间；容量会自动增长，且「roughly equivalent to Vector, except that it is unsynchronized」。</p><p>官方 LinkedList 文档说它是「Doubly-linked list implementation of the List and Deque interfaces」，按下标访问会从更近的一端开始遍历。所以「链表增删快」只在已经拿到节点位置时成立；直接 <code>add(index, e)</code> 仍要先定位，整体是 O(n)。</p>' },
      { h: '场景与取舍', html: '<ul><li>随机访问、遍历、排序、末尾追加、读多写少 → ArrayList，通常也是默认选择。</li><li>需要队列/双端队列语义，或已经持有节点引用并频繁在迭代中删除 → LinkedList。</li><li>中间插入删除不能无脑选 LinkedList：先遍历定位的成本往往超过 ArrayList 的数组搬移。<code>System.arraycopy</code> 是 native 方法，实际很快。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>ArrayList 为什么实现 RandomAccess？</strong> 这是标记接口，表示支持快速随机访问；通用算法可据此选择按下标遍历而不是迭代器。</li><li><strong>尾部插入谁快？</strong> ArrayList 尾部追加摊还 O(1)，LinkedList 尾插也是 O(1)；但 ArrayList 内存局部性更好，实际通常更快。</li><li><strong>两者线程安全吗？</strong> 都不安全。需要线程安全时用 Collections.synchronizedList 或 CopyOnWriteArrayList，而不是 Vector。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「LinkedList 增删一定比 ArrayList 快」——中间增删要先遍历定位。</li><li>说「LinkedList 查询一定慢」——顺序遍历并不慢，慢的是按 index 随机访问。</li><li>说「ArrayList 查询一定快」——尾部追加摊还 O(1)，但扩容那一次是 O(n)。</li></ul>' }
    ],
    sourceHints: [
      { title: 'ArrayList 和 LinkedList 有什么区别?（阿里巴巴后端面经）', url: 'https://mianshidashi.cn/interview-questions/alibaba/backend-development/alibaba-engineering-candidate-13be333b', note: '公开面经题，明确出自阿里巴巴后端开发工程师面经；只用于确认题目真实存在' },
      { title: '2020年Java集合类面试题及答案', url: 'https://www.bjpowernode.com/javazixun/5450.html', note: '公开题集，含本题及 RandomAccess 追问' },
      { title: 'ArrayList与LinkedList', url: 'https://notes.kamacoder.com/java/arraylist-vs-linkedlist.html', note: '公开考点笔记，含「面试官可能的追问」' }
    ],
    refs: [
      { title: 'ArrayList (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/ArrayList.html', supports: '可扩容数组实现；get/set/iterator 常数时间；add 摊还常数；与 Vector 的区别是不synchronized' },
      { title: 'LinkedList (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/LinkedList.html', supports: '双向链表实现 List 和 Deque；按 index 访问会从较近一端遍历' },
      { title: 'OpenJDK 8u ArrayList.java', url: 'https://raw.githubusercontent.com/openjdk/jdk8u/master/jdk/src/share/classes/java/util/ArrayList.java', supports: 'add 调用 ensureCapacityInternal(size + 1)；grow 按 1.5 倍扩容' }
    ]
  },
  {
    id: 'arraylist-capacity-growth',
    title: 'ArrayList 的扩容机制？初始容量是多少？',
    category: '集合',
    date: '2026-12-01',
    time: '22:22',
    read: 6,
    hot: true,
    tags: ['ArrayList', '扩容', '集合'],
    summary: '默认构造容量 10，JDK 8 在首次 add 时才真正分配；容量不足时按 old + (old >> 1) 约 1.5 倍扩容，再用 Arrays.copyOf 搬元素。',
    sections: [
      { h: '30 秒速答', html: '<p>无参构造的<strong>初始容量是 10</strong>，但 JDK 8 是懒加载：底层数组第一次 <code>add</code> 时才初始化为 10。当 <code>size + 1 &gt; elementData.length</code> 时触发 <code>grow()</code>，新容量按 <code>old + (old &gt;&gt; 1)</code> 计算，也就是约 1.5 倍；若还不够就直接用所需最小容量，最后 <code>Arrays.copyOf</code> 复制。</p>' },
      { h: '源码流程', html: '<p><code>add(e)</code> 先调 <code>ensureCapacityInternal(size + 1)</code> → <code>calculateCapacity</code> 在默认空表时取 <code>max(10, minCapacity)</code> → <code>ensureExplicitCapacity</code> 判断 <code>minCapacity - elementData.length &gt; 0</code> → 调 <code>grow(minCapacity)</code>。</p><p><code>grow()</code> 关键三行：<code>newCapacity = oldCapacity + (oldCapacity &gt;&gt; 1)</code>；若仍小于 minCapacity 就用 minCapacity；若超过 <code>MAX_ARRAY_SIZE</code> 走 <code>hugeCapacity</code>。</p>' },
      { h: '场景与取舍', html: '<p>预估元素个数时，直接 <code>new ArrayList&lt;&gt;(expectedSize)</code> 或先 <code>ensureCapacity(expectedSize)</code>，可以减少反复扩容和数组复制。官方 ArrayList 文档也明确建议批量插入前调用 <code>ensureCapacity</code>。</p><p>注意 <code>new ArrayList(10)</code> 的容量就是 10，这和 HashMap 会把 10 向上取到 16 不一样。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么是 1.5 倍而不是 2 倍？</strong> 1.5 倍在空间浪费和扩容频率之间折中；2 倍扩容快但更容易浪费内存。</li><li><strong>size 和 capacity 一样吗？</strong> 不一样。size 是元素个数，capacity 是底层数组长度；capacity 总是 ≥ size。</li><li><strong>初始容量传负数会怎样？</strong> 构造函数抛 <code>IllegalArgumentException</code>。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「初始容量是 0」——JDK 8 无参构造底层先是空数组常量，但首次 add 会扩到默认容量 10，面试口径答 10。</li><li>说「每次扩容 2 倍」——ArrayList 是 1.5 倍，HashMap 才是 2 倍。</li><li>说「add 一定 O(1)」——摊还 O(1)，触发扩容那次是 O(n)。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java集合高频面试题', url: 'https://gitcode.csdn.net/6a2670d1662f9a54cb7b4346.html', note: '公开题集，含「ArrayList扩容机制？初始容量是多少？」' },
      { title: 'Java高频面试题2：集合框架', url: 'https://blog.csdn.net/gaosw0521/article/details/146989480', note: '公开高频题清单，确认扩容机制常问' }
    ],
    refs: [
      { title: 'ArrayList (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/ArrayList.html', supports: '无参构造初始容量 10；capacity 定义；add 摊还常数；建议批量插入前调用 ensureCapacity' },
      { title: 'OpenJDK 8u ArrayList.java', url: 'https://raw.githubusercontent.com/openjdk/jdk8u/master/jdk/src/share/classes/java/util/ArrayList.java', supports: 'DEFAULT_CAPACITY=10；grow 中 newCapacity = oldCapacity + (oldCapacity >> 1)；calculateCapacity 取 max(10, minCapacity)' }
    ]
  },
  {
    id: 'arraylist-thread-safety',
    title: '如何保证 ArrayList 的线程安全？CopyOnWriteArrayList 原理？',
    category: '集合',
    date: '2026-12-01',
    time: '22:21',
    read: 7,
    hot: false,
    tags: ['ArrayList', 'CopyOnWriteArrayList', '并发'],
    summary: 'ArrayList 非线程安全。可选方案：外部同步、Collections.synchronizedList、Vector（遗留）、CopyOnWriteArrayList（写时复制，读多写少）。',
    sections: [
      { h: '30 秒速答', html: '<p>官方 ArrayList 文档明确说：多线程至少一个线程结构性修改时必须外部同步。落地方案有四类：自己加锁、<code>Collections.synchronizedList</code>、遗留的 <code>Vector</code>、以及 <code>CopyOnWriteArrayList</code>。</p><p>CopyOnWriteArrayList 的核心是一次写操作就复制整个底层数组，在副本上改完再替换引用；读操作直接读旧数组，不需要加锁，迭代器拿的是创建时的快照。</p>' },
      { h: 'CopyOnWriteArrayList 原理', html: '<p>官方 Javadoc 说它是「A thread-safe variant of ArrayList in which all mutative operations are implemented by making a fresh copy of the underlying array」。</p><p>迭代器是「snapshot」风格：使用迭代器创建时数组的引用，这个数组在迭代器生命周期内不变，所以遍历不加锁，也不会抛 <code>ConcurrentModificationException</code>；但它不会反映之后的修改，且迭代器自身的 <code>remove/set/add</code> 会抛 <code>UnsupportedOperationException</code>。</p>' },
      { h: '场景与取舍', html: '<ul><li>读多写少、遍历远多于修改、且不希望遍历时加锁 → CopyOnWriteArrayList。官方也说它「ordinarily too costly」，只在遍历远多于修改时才可能更高效。</li><li>通用场景、读写都不少 → <code>Collections.synchronizedList</code> 或自己用锁保护；注意遍历时仍需手动同步。</li><li><code>Vector</code> 是历史遗留类，所有方法 synchronized，并发性能和扩展性都不如现代方案，不推荐新代码使用。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>CopyOnWriteArrayList 是强一致吗？</strong> 不是。它提供快照语义，读可能看到旧数据，属于最终一致。</li><li><strong>为什么写操作很贵？</strong> 每次修改都要复制整个数组，复杂度 O(n)，写越多越不合适。</li><li><strong>迭代器会抛 ConcurrentModificationException 吗？</strong> 不会，因为遍历的是不变快照；但也看不到新写入的数据。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 CopyOnWriteArrayList 当万能线程安全 List——高频写场景会非常慢。</li><li>以为 <code>synchronizedList</code> 之后迭代也不用同步——官方要求遍历时手动同步该 list。</li><li>推荐 Vector 作为首选——它是遗留方案。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java 集合面试题总结(超详细版)', url: 'https://gitcode.csdn.net/69b132ca54b52172bc608a49.html', note: '公开题集，含「如何实现 ArrayList 的线程安全 / CopyOnWriteArrayList」' },
      { title: 'Java高频面试题2：集合框架', url: 'https://blog.csdn.net/gaosw0521/article/details/146989480', note: '公开高频题清单，确认线程安全方案常问' }
    ],
    refs: [
      { title: 'ArrayList (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/ArrayList.html', supports: '非 synchronized；结构性修改必须外部同步；建议用 Collections.synchronizedList' },
      { title: 'CopyOnWriteArrayList (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/CopyOnWriteArrayList.html', supports: '写时复制；快照迭代器；遍历无锁且不抛 ConcurrentModificationException；通常成本高，适合遍历远多于修改' },
      { title: 'Collection (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/Collection.html', supports: '集合实现的同步策略由各自决定；并发修改下行为未定义' }
    ]
  },
  {
    id: 'array-vs-collection',
    title: '数组和集合（Collection）的区别？',
    category: '集合',
    date: '2026-12-01',
    time: '22:20',
    read: 5,
    hot: false,
    tags: ['数组', 'Collection', '集合'],
    summary: '数组长度固定、可存基本类型、按下标访问；Collection 长度可变、只能存对象、API 丰富，是集合框架的根接口。',
    sections: [
      { h: '30 秒速答', html: '<p>数组是语言内置的容器：<strong>长度创建后固定</strong>，元素类型单一，可以直接存基本类型，用下标访问，<code>length</code> 属性取长度。</p><p>Collection 是集合框架的根接口：<strong>长度可变</strong>，只能存对象（基本类型自动装箱），提供增删改查、迭代、批量操作等 API，具体行为由 List/Set/Queue 等实现决定。</p>' },
      { h: '为什么会有两套', html: '<p>Oracle 官方教程把数组定义为「a container object that holds a fixed number of values of a single type」，并明确「After creation, its length is fixed」。</p><p>官方 Collection 文档说它是「The root interface in the collection hierarchy」，代表一组对象（elements），有些实现允许重复、有些不允许，有些有序、有些无序；JDK 不直接实现它，而是提供 List、Set 等更具体的子接口。</p>' },
      { h: '场景与取舍', html: '<ul><li>长度固定、类型确定、需要存基本类型、追求极低开销 → 数组。</li><li>需要动态增删、泛型、丰富操作、集合算法 → Collection 体系。</li><li>两者可互转：<code>Arrays.asList()</code> 可把数组转成 List，但返回的是固定长度的 List，不能 add/remove；Java 9+ 可用 <code>List.of()</code> 得到不可修改列表。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>Collection 和 Collections 有什么区别？</strong> Collection 是接口；Collections 是工具类，提供 sort、reverse、synchronizedList 等静态方法。</li><li><strong>数组能存基本类型，集合呢？</strong> 集合只能存对象，<code>int</code> 会装箱成 <code>Integer</code>。</li><li><strong>数组有 length 属性，String 呢？</strong> 数组用 <code>length</code> 属性，String 用 <code>length()</code> 方法，集合用 <code>size()</code> 方法。</li></ul>' },
      { h: '易错点', html: '<ul><li>以为 <code>Arrays.asList(arr)</code> 得到的是可变的 ArrayList——它长度固定。</li><li>说集合可以存基本类型——实际存的是包装类对象。</li><li>把 Collection 和 Collections 混为一谈。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java集合高频面试题', url: 'https://gitcode.csdn.net/6a2670d1662f9a54cb7b4346.html', note: '公开题集，含「数组(Array)和集合(Collection)的区别?」' },
      { title: '集合类在 Java 面试题中的常见考点', url: 'https://bbs.huaweicloud.com/blogs/451790', note: '公开考点文章，确认数组与集合对比是常见题' }
    ],
    refs: [
      { title: 'Arrays (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/java/nutsandbolts/arrays.html', supports: '数组保存固定数量、单一类型的值；创建后长度固定' },
      { title: 'Collection (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/Collection.html', supports: 'Collection 是集合层级根接口，代表一组元素；JDK 提供 List/Set 等更具体子接口' },
      { title: 'List (Java Platform SE 9)', url: 'https://docs.oracle.com/javase/9/docs/api/java/util/List.html', supports: 'List.of() 静态工厂创建 structurally immutable 列表，不允许 null 元素' }
    ]
  },
  {
    id: 'hashset-internals',
    title: 'HashSet 的底层原理是什么？',
    category: '集合',
    date: '2026-12-01',
    time: '22:19',
    read: 6,
    hot: true,
    tags: ['HashSet', 'HashMap', 'Set'],
    summary: 'HashSet 底层是 HashMap：元素存在 key 上，value 是固定对象 PRESENT；add() 就是 map.put(e, PRESENT) == null。',
    sections: [
      { h: '30 秒速答', html: '<p>HashSet 是 Set 接口基于 HashMap 的实现。内部字段是 <code>HashMap&lt;E,Object&gt; map</code>，元素 e 作为 key，value 是一个固定静态对象 <code>PRESENT</code>；<code>add(e)</code> 实际执行 <code>map.put(e, PRESENT) == null</code>。</p><p>它默认容量 16、负载因子 0.75，基本操作平均 O(1)，不保证迭代顺序，允许一个 null 元素，非线程安全。</p>' },
      { h: '源码与结构', html: '<p>OpenJDK 8u 源码：<code>private transient HashMap map;</code>、<code>private static final Object PRESENT = new Object();</code>、无参构造 <code>map = new HashMap&lt;&gt;()</code>、<code>add(E e) { return map.put(e, PRESENT) == null; }</code>、<code>iterator() { return map.keySet().iterator(); }</code>。</p><p>所以 HashSet 几乎没有自己的存储逻辑，去重、扩容、哈希冲突、树化全部复用 HashMap 的机制。</p>' },
      { h: '场景与取舍', html: '<ul><li>只需要快速去重、判断元素是否存在 → HashSet。</li><li>需要保留插入顺序 → LinkedHashSet（内部是 LinkedHashMap）。</li><li>需要按自然顺序或 Comparator 排序 → TreeSet（红黑树）。</li><li>多线程场景 → 用 <code>Collections.synchronizedSet</code> 或并发集合，HashSet 本身不安全。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>HashSet 有 value 吗？</strong> 有，但只是一个固定占位对象 PRESENT，用户看不到，也不参与业务。</li><li><strong>HashSet 扩容跟谁走？</strong> 完全跟底层 HashMap：默认 16 × 0.75 = 12，超过阈值按 2 倍扩容。</li><li><strong>为什么迭代顺序不稳定？</strong> 元素按 hash 散布到桶里，扩容后桶数变化，顺序也可能变。</li></ul>' },
      { h: '易错点', html: '<ul><li>说 HashSet 底层是自己实现的哈希表——它只是 HashMap 的包装。</li><li>说 HashSet 没有 value——有 PRESENT 占位。</li><li>把 HashSet 的不保证顺序理解成「按插入顺序」。要顺序请用 LinkedHashSet。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java面试题 从源码角度分析HashSet实现原理?', url: 'https://www.cnblogs.com/marsitman/p/11215892.html', note: '公开面试题，含面试官问答形式「HashSet 如何保证元素不重复」' },
      { title: 'Java基础 set集合', url: 'https://devpress.csdn.net/v1/article/detail/160828626', note: '公开题集，确认 HashSet 底层原理是常见题' }
    ],
    refs: [
      { title: 'HashSet (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/HashSet.html', supports: '基于 HashMap；不保证迭代顺序；允许 null；默认容量 16、负载因子 0.75；基本操作常数时间' },
      { title: 'OpenJDK 8u HashSet.java', url: 'https://raw.githubusercontent.com/openjdk/jdk8u/master/jdk/src/share/classes/java/util/HashSet.java', supports: 'map 字段、PRESENT 常量、add 调用 map.put(e, PRESENT)==null、iterator 返回 map.keySet().iterator()' },
      { title: 'HashMap (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/HashMap.html', supports: 'HashMap 的 put 语义与 key 唯一性，支撑 HashSet 的去重机制' }
    ]
  },
  {
    id: 'hashset-no-duplicates',
    title: 'HashSet 为什么不能存重复元素？怎么判断重复？',
    category: '集合',
    date: '2026-12-01',
    time: '22:18',
    read: 6,
    hot: true,
    tags: ['HashSet', '去重', 'hashCode'],
    summary: '因为底层 HashMap 的 key 唯一。判断重复分两步：先 hashCode 定位桶，再 equals 比较；两者都满足才视为重复元素。',
    sections: [
      { h: '30 秒速答', html: '<p>HashSet 把元素放进底层 HashMap 的 key，而 HashMap 的 key 不允许重复。源码里 <code>add(e)</code> 就是 <code>map.put(e, PRESENT) == null</code>：如果 key 已存在，put 返回旧值，add 返回 false，集合不变。</p><p>判断重复时先用 <code>hashCode()</code> 算哈希、定位桶；如果该桶已有节点，再用 <code>equals()</code> 逐个比较。<strong>hashCode 相同且 equals 为 true</strong>，才判定为同一个元素。</p>' },
      { h: '为什么是两步', html: '<p>如果只用 hashCode，哈希冲突时会把不同对象误判为重复；如果只用 equals，每次都要和所有元素比较，退化为 O(n)。哈希集合的思路是：先靠 hashCode 快速缩小范围，再靠 equals 精确确认。</p><p>Set 接口文档的形式化表述是：不存在一对元素满足 <code>e1.equals(e2)</code>。所以「重复」的语义最终由 equals 决定，hashCode 只负责定位。</p>' },
      { h: '自定义对象怎么办', html: '<p>向 HashSet 存自定义对象时，必须<strong>同时重写 hashCode 和 equals</strong>。Object 默认的 equals 比较对象地址，默认的 hashCode 通常与地址相关；如果只重写了 equals 按业务字段比较，但没重写 hashCode，两个逻辑相等的对象会落到不同桶，HashSet 就认不出它们是重复的。</p>' },
      { h: '高频追问', html: '<ul><li><strong>hashCode 相同但 equals 为 false 会怎样？</strong> 两个元素会挂在同一个桶里，但都被保留，这就是哈希冲突，只是查询会慢一点。</li><li><strong>equals 为 true 但 hashCode 不同会怎样？</strong> 违反 Object 契约，HashSet 会把它们当两个元素，出现重复。</li><li><strong>add 返回什么？</strong> 成功加入返回 true；元素已存在返回 false。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「hashCode 相同就是重复元素」——还必须先定位到同一桶，再用 equals 判断。</li><li>只重写 equals 不重写 hashCode——最常见的自定义对象去重坑。</li><li>用可变字段参与 hashCode——对象放入 HashSet 后字段变化，会导致 contains/remove 找不到。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java面试题 从源码角度分析HashSet实现原理?', url: 'https://www.cnblogs.com/marsitman/p/11215892.html', note: '公开面试题，含面试官问「HashSet 如何保证元素不重复」' },
      { title: 'Java基础 set集合', url: 'https://devpress.csdn.net/v1/article/detail/160828626', note: '公开题集，含去重原理与 hashCode/equals 判断过程' },
      { title: '为什么重写 equals() 时必须重写 hashCode()？', url: 'https://developer.cloud.tencent.com/article/2389470', note: '公开面试题，确认哈希集合去重依赖两个方法' }
    ],
    refs: [
      { title: 'HashSet (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/HashSet.html', supports: 'add 在元素不存在时加入；基于 HashMap；equals 语义来自 Set 接口' },
      { title: 'OpenJDK 8u HashSet.java', url: 'https://raw.githubusercontent.com/openjdk/jdk8u/master/jdk/src/share/classes/java/util/HashSet.java', supports: 'add(E e) 实现为 map.put(e, PRESENT)==null；contains 委托 map.containsKey' },
      { title: 'Object (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html', supports: 'hashCode 契约：相等对象必须有相等哈希码；equals 相等关系要求' },
      { title: 'HashMap (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/HashMap.html', supports: 'HashMap 根据 key 的 hashCode 定位桶，用 equals 找到正确节点' }
    ]
  },
  {
    id: 'hashset-unordered-null',
    title: 'HashSet 为什么无序？允许 null 吗？',
    category: '集合',
    date: '2026-12-01',
    time: '22:17',
    read: 5,
    hot: false,
    tags: ['HashSet', 'null', '顺序'],
    summary: 'HashSet 按元素 hash 散布到 HashMap 的桶里，迭代按桶顺序，官方明确不保证顺序；它允许一个 null 元素，因为 HashMap 允许一个 null key。',
    sections: [
      { h: '30 秒速答', html: '<p>HashSet 的迭代顺序由底层 HashMap 的桶位置决定，而不是插入顺序。官方 Javadoc 明确说「makes no guarantees as to the iteration order」，也不保证顺序随时间不变。扩容后桶数变化，遍历顺序也可能变。</p><p>它允许 <strong>一个</strong> null 元素：因为底层 HashMap 允许一个 null key。Set 接口本身也规定最多一个 null 元素。</p>' },
      { h: '为什么无序', html: '<p><code>add(e)</code> 把 e 当 key 放进 HashMap，存储位置由 <code>hash(key)</code> 决定。遍历 HashMap 的 <code>keySet()</code> 是按桶从前往后扫，所以顺序取决于元素 hash 和当前桶数组容量，与插入先后无关。</p><p>这也解释了为什么扩容后顺序可能变：旧容量 16 时两个元素可能在不同桶，扩容到 32 后可能重新分布。</p>' },
      { h: '场景与取舍', html: '<ul><li>不关心顺序，只要快速去重 → HashSet。</li><li>要插入顺序 → LinkedHashSet，它在 HashMap 之外额外维护双向链表。</li><li>要按自然顺序或 Comparator 排序 → TreeSet，底层红黑树；自然排序下不允许 null。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>HashSet 是完全随机的吗？</strong> 不是。顺序由 hash 和桶结构决定，只是「不保证」稳定，不代表每次随机。</li><li><strong>能存多个 null 吗？</strong> 不能，Set 接口规定最多一个 null，HashMap 也只允许一个 null key。</li><li><strong>TreeSet 允许 null 吗？</strong> 自然排序下不允许，add 会抛 NullPointerException。</li></ul>' },
      { h: '易错点', html: '<ul><li>说 HashSet 按插入顺序输出——那是 LinkedHashSet。</li><li>说 HashSet 不允许 null——HashMap 允许一个 null key，所以 HashSet 允许一个 null。</li><li>用 LinkedHashMap 的语义去理解 HashSet——HashSet 底层是 HashMap，不是 LinkedHashMap。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java基础 set集合', url: 'https://devpress.csdn.net/v1/article/detail/160828626', note: '公开题集，含「HashSet 为什么无序 / 允许 null 吗」相关考点' },
      { title: '集合框架Set接口', url: 'https://cloud.tencent.com.cn/developer/article/2561453', note: '公开文章，含面试官问「HashSet 和 TreeSet 有什么区别」及 null 语义' }
    ],
    refs: [
      { title: 'HashSet (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/HashSet.html', supports: '基于 HashMap；不保证迭代顺序且不保证恒定；允许 null 元素；iterator 返回元素无特定顺序' },
      { title: 'Set (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/Set.html', supports: 'Set 最多一个 null 元素；iterator 不保证顺序，除非具体实现提供保证' },
      { title: 'OpenJDK 8u HashSet.java', url: 'https://raw.githubusercontent.com/openjdk/jdk8u/master/jdk/src/share/classes/java/util/HashSet.java', supports: 'iterator 返回 map.keySet().iterator()；底层 map 是 HashMap' },
      { title: 'LinkedHashSet (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/LinkedHashSet.html', supports: '通过双向链表维护插入顺序，迭代顺序可预测' },
      { title: 'TreeSet (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/TreeSet.html', supports: '按自然排序或 Comparator 排序；自然排序下 null 元素触发 NullPointerException' }
    ]
  },
  {
    id: 'equals-hashcode-contract',
    title: '为什么重写 equals() 必须重写 hashCode()？',
    category: '集合',
    date: '2026-12-01',
    time: '22:16',
    read: 7,
    hot: true,
    tags: ['equals', 'hashCode', 'HashSet'],
    summary: 'Object 契约规定：相等对象必须有相等哈希码。哈希集合先用 hashCode 定位桶、再用 equals 判断，只重写一个会让逻辑相等对象被当成不同对象。',
    sections: [
      { h: '30 秒速答', html: '<p>因为两条规则必须同时成立：第一，<strong>Object 规范规定相等的对象必须有相等的 hashCode</strong>；第二，HashMap/HashSet 先按 hashCode 定位桶，再按 equals 精确比较。只重写 equals 不重写 hashCode，两个逻辑相等的对象会落到不同桶，哈希集合根本不会调用 equals 比较它们，于是出现重复、查不到、删不掉。</p>' },
      { h: '契约原文怎么说的', html: '<p>Oracle Object 文档：hashCode 契约要求「If two objects are equal according to the equals(Object) method, then calling the hashCode method on each of the two objects must produce the same integer result」；但也明确「not required」让不相等对象产生不同哈希码。</p><p>equals 契约要求自反、对称、传递、一致，且任何非 null 的 x 都满足 <code>x.equals(null) == false</code>。文档最后一句直接点明：重写 equals 时通常必须重写 hashCode，以维持「equal objects must have equal hash codes」。</p>' },
      { h: '放进 HashSet 会发生什么', html: '<p>假设 Person 按 name+age 重写了 equals，但没重写 hashCode：<code>p1</code> 和 <code>p2</code> 业务上相等，却因为 Object 默认 hashCode 不同，被放进不同桶。此时 <code>set.contains(p2)</code> 返回 false，<code>add(p2)</code> 也会成功——Set 的唯一性被破坏。</p><p>反过来，hashCode 相同但 equals 为 false 是允许的，只是哈希冲突，节点会挂到同一个桶里。</p>' },
      { h: '场景与取舍', html: '<ul><li>自定义类要作为 HashMap 的 key 或 HashSet 的元素 → 必须同时重写 equals 和 hashCode，且用同一组字段。</li><li>Java 16+ 的 record 会自动生成 equals/hashCode；String、Integer 等包装类已经正确实现，适合做 key。</li><li>参与 equals/hashCode 的字段最好不可变；对象放入集合后再改字段，会导致 contains/remove 失效。</li></ul>' },
      { h: '易错点', html: '<ul><li>认为「hashCode 相等就代表对象相等」——冲突很常见，最终以 equals 为准。</li><li>只重写 equals，忘了 hashCode——高频扣分项。</li><li>用可变字段参与 hashCode 并把对象放进 HashSet——改字段后找不到元素。</li></ul>' }
    ],
    sourceHints: [
      { title: '【面试题精讲】为什么重写equals时必须重写hashCode方法?', url: 'https://cloud.tencent.com/developer/article/2336053', note: '公开面试题精讲，确认题目真实存在' },
      { title: '面试题系列：为什么重写 equals 方法时一定要重写 hashCode 方法？', url: 'https://cs.enmotech.com/db/1891402970445656064', note: '公开题集，确认常问及典型追问' },
      { title: 'HashMap、HashTable、ConcurrentHashMap、HashSet区别', url: 'https://www.cnblogs.com/aspirant/p/8901771.html', note: '公开面试题合集，含 HashSet 与 equals/hashCode 的关系' }
    ],
    refs: [
      { title: 'Object (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html', supports: 'equals 五条契约；hashCode 三条契约；重写 equals 时通常必须重写 hashCode' },
      { title: 'HashMap (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/HashMap.html', supports: 'HashMap 依据 key 的 hashCode 定位桶，用 equals 找到正确节点' },
      { title: 'HashSet (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/HashSet.html', supports: 'HashSet 基于 HashMap，不含重复元素，元素唯一性依赖底层 key 语义' }
    ]
  }
];
