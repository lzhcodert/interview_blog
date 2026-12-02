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
  },
  {
    id: 'io-stream-classification',
    title: 'Java 中流按方向、处理单位、实现功能分别怎么分类？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:38',
    read: 5,
    hot: true,
    tags: ['IO流', 'InputStream', 'Reader'],
    summary: '按方向分输入/输出流，按处理单位分字节流/字符流，按功能分节点流/处理流。四大抽象基类是 InputStream、OutputStream、Reader、Writer。',
    sections: [
      { h: '30 秒速答', html: '<p>三层分类一起答：</p><ol><li><strong>按方向</strong>：输入流（读进程序）与输出流（写出程序）。</li><li><strong>按处理单位</strong>：字节流（<code>InputStream</code>/<code>OutputStream</code>，以 byte 为单位）与字符流（<code>Reader</code>/<code>Writer</code>，以 char 为单位）。</li><li><strong>按实现功能</strong>：节点流（直接连数据源，如 <code>FileInputStream</code>）与处理流（包装已有流做增强，如 <code>BufferedReader</code>）。</li></ol><p>四个抽象基类就是 <code>InputStream</code>、<code>OutputStream</code>、<code>Reader</code>、<code>Writer</code>。</p>' },
      { h: '为什么这么分', html: '<p>Oracle 教程把流定义为「a sequence of data」，源文件可以是磁盘文件、设备、内存数组或网络 Socket。方向回答数据往哪走；单位回答一次搬运多少、要不要做编码转换；功能回答这层流是直接碰数据源，还是在别人身上做增强。</p><p>官方 Javadoc 明确：<code>InputStream</code> 是所有字节输入流的超类；<code>Reader</code> 是「abstract class for reading character streams」。<code>InputStreamReader</code> 是从字节流到字符流的桥，读字节并按 charset 解码成字符。</p>' },
      { h: '场景与取舍', html: '<ul><li>图片、音频、jar、网络字节 → 字节流，原样搬运不碰编码。</li><li>文本（txt、csv、XML）→ 字符流，显式指定 <code>StandardCharsets.UTF_8</code>，避免依赖平台默认编码。</li><li>频繁小读写 → 用缓冲流包一层，减少底层系统调用。</li><li>要新增功能（缓冲、转换、打印、序列化）→ 处理流套节点流，这就是装饰器模式。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>Reader 和 InputStream 根本区别？</strong> 一个按字符并做解码，一个按原始字节不解码。</li><li><strong>处理流的构造器为什么必须传另一个流？</strong> 因为它不直接连数据源，必须包装一个已有流。官方教程的写法就是 <code>new BufferedReader(new FileReader(...))</code>。</li><li><strong>四大基类有哪些常见子类？</strong> 字节：FileInputStream / ByteArrayInputStream / ObjectInputStream；字符：FileReader / StringReader / BufferedReader。</li></ul>' },
      { h: '易错点', html: '<ul><li>把「字符流是两个字节」当定义——Java char 是 16 位，但一个字符占几个字节取决于编码，UTF-8 下可能是 1～4 字节。</li><li>说字节流一定比字符流快——脱离场景不成立；文本处理用字符流省掉自己解码的麻烦。</li><li>把 PrintStream、ObjectInputStream 当成节点流——它们都是处理流。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java IO面试题', url: 'https://www.bjpowernode.com/tutorial_baseinterviewquestions/202.html', note: '公开题集，含「Java 中有几种类型的流」' },
      { title: 'java io面试题_JavaIO流常见面试题', url: 'https://cloud.tencent.com/developer/article/2089762', note: '公开题集，按方向/单位/功能三种分类法都出现' }
    ],
    refs: [
      { title: 'I/O Streams (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/io/streams.html', supports: '流是 a sequence of data；数据源可以是文件、设备、数组、Socket' },
      { title: 'InputStream (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/InputStream.html', supports: '字节输入流超类，实现 Closeable/AutoCloseable' },
      { title: 'Reader (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/Reader.html', supports: 'Reader 是字符流抽象类，子类必须实现 read(char[],int,int) 和 close()' },
      { title: 'InputStreamReader (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/InputStreamReader.html', supports: '字节流到字符流的桥，按 charset 解码' }
    ]
  },
  {
    id: 'io-byte-vs-char',
    title: '字节流和字符流的区别？什么时候用哪个？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:37',
    read: 5,
    hot: true,
    tags: ['字节流', '字符流', '编码'],
    summary: '字节流以 byte 为单位、不碰编码；字符流以 char 为单位、底层自动做字节到字符的解码。二进制用字节流，文本用字符流并显式指定 charset。',
    sections: [
      { h: '30 秒速答', html: '<p>三点就够：<strong>单位不同</strong>（byte 8 位 vs char 16 位）、<strong>是否解码不同</strong>（字节流原样搬运，字符流经 charset 解码）、<strong>基类不同</strong>（InputStream/OutputStream vs Reader/Writer）。</p><p>选法：图片/音频/压缩包/网络传输用字节流；txt/CSV/XML 这类文本用字符流，并且自己指定 <code>StandardCharsets.UTF_8</code>，别用平台默认编码。</p>' },
      { h: '为什么这么设计', html: '<p>底层设备只认字节。字符流并不是另一套物理通道，而是「字节流 + 编码表」的包装：官方说 <code>InputStreamReader</code> 是 bridge from byte streams to character streams，reads bytes and decodes them into characters using a specified charset。</p><p>每次调用 <code>InputStreamReader.read()</code> 可能从底层读一个或多个字节，为了高效解码还会预读更多字节。所以字符流天然带一层缓冲区语义。</p>' },
      { h: '场景与取舍', html: '<ul><li>复制文件、上传下载、序列化对象 → 字节流，避免任何编码介入。</li><li>读配置文件、日志、CSV → 字符流，显式指定编码才不会在中文/emoji 上乱码。</li><li>不确定文件类型 → 先用字节流，文本自己按 charset 解码，可控性最高。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>字符流内部是不是还是会变成字节？</strong> 是。它包在字节流外面，读字节再按 charset 解码。</li><li><strong>为什么不用默认编码？</strong> 平台默认编码随系统/区域变化，同一份文件换台机器就可能乱码。</li><li><strong>FileReader 能指定编码吗？</strong> Java 8 的 <code>FileReader</code> 构造器不能指定 charset；要指定就用 <code>new InputStreamReader(new FileInputStream(f), StandardCharsets.UTF_8)</code>。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「字符流一定比字节流慢」——多一层解码不等于慢，文本场景反而省掉手写解码。</li><li>说「一个字符固定两个字节」——UTF-8 下汉字通常 3 字节，emoji 4 字节。</li><li>用字节流读文本后按错误 charset 解码，这是乱码最常见的来源。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java 中输入输出流核心面试题怎么回答', url: 'https://m.php.cn/faq/3396556.html', note: '公开题集，含「字节流和字符流的区别」三要点' },
      { title: 'Java IO 流面试核心问题全解析', url: 'https://blog.gitcode.com/001d5debb1cc706a1f393c43324a642a.html', note: '公开题集，含字节流 vs 字符流对比' }
    ],
    refs: [
      { title: 'InputStreamReader (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/InputStreamReader.html', supports: 'bridge from byte streams to character streams；按 charset 解码；每次 read 可能读多个字节并预读' },
      { title: 'Reader (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/Reader.html', supports: 'Reader 是字符流抽象类；read() 返回 0 到 65535 的字符或 -1' },
      { title: 'I/O Streams (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/io/streams.html', supports: '流支持多种数据，包括 simple bytes 和 localized characters' }
    ]
  },
  {
    id: 'io-node-vs-processing',
    title: '节点流和处理流有什么区别？为什么处理流构造器必须传另一个流？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:36',
    read: 5,
    hot: true,
    tags: ['节点流', '处理流', '装饰器模式'],
    summary: '节点流直接连接数据源，处理流包装已有流来增强功能。构造器必须传入被包装的流，因为它本身不持有数据源。这是装饰器模式的落地。',
    sections: [
      { h: '30 秒速答', html: '<p>节点流（低级流）直接从文件、内存、Socket 读写，例如 <code>FileInputStream</code>；处理流（高级流）不直接连数据源，而是包住一个已有流来加功能，例如 <code>BufferedInputStream</code>、<code>InputStreamReader</code>、<code>ObjectInputStream</code>。</p><p>处理流构造器必须传另一个流，正是因为它自己的职责只是「增强」，数据从哪来往哪去由被包装的流决定。</p>' },
      { h: '为什么这么设计', html: '<p>这就是装饰器模式：每个处理流只负责一种能力——缓冲、编码转换、基本类型读写、对象序列化——需要哪个能力就套哪一层，而不是为每种组合写一个类。</p><p>官方教程的标准写法就是包装：<code>new BufferedReader(new FileReader(path))</code>；<code>InputStreamReader</code> 的构造器也要求传入 <code>InputStream</code>。</p>' },
      { h: '场景与取舍', html: '<ul><li>只要最简单的读写 → 一个节点流就够。</li><li>频繁小读写 → 外面套 <code>BufferedInputStream</code>/<code>BufferedReader</code>。</li><li>读文本并按 UTF-8 解码 → 套 <code>InputStreamReader</code>。</li><li>读写对象 → 套 <code>ObjectInputStream</code>/<code>ObjectOutputStream</code>。</li></ul><p>层数不是越多越好：每层多一次方法调用，够用即可。</p>' },
      { h: '高频追问', html: '<ul><li><strong>处理流能单独 new 出来用吗？</strong> 不能，它没有自己的数据源，构造器要求传入一个流对象。</li><li><strong>多个流包装后怎么关闭？</strong> 关最外层即可，close 会传递到被包装的流；更推荐 try-with-resources，按创建相反顺序自动关闭。</li><li><strong>BufferedReader 属于什么流？</strong> 处理流中的缓冲字符流，经典方法是 <code>readLine()</code>。</li></ul>' },
      { h: '易错点', html: '<ul><li>把「处理流」和「转换流」混为一谈——转换流只是处理流的一种。</li><li>手工关闭内层流却漏掉外层，可能丢失缓冲区里未写出的数据。</li><li>说装饰器模式在这里是「继承增强」——实际是组合包装，不是继承。</li></ul>' }
    ],
    sourceHints: [
      { title: 'java io面试题_JavaIO流常见面试题', url: 'https://cloud.tencent.com/developer/article/2089762', note: '公开题集，含节点流/处理流分类与构造器特征' },
      { title: 'Java IO 流面试核心问题全解析', url: 'https://blog.gitcode.com/001d5debb1cc706a1f393c43324a642a.html', note: '公开题集，明确把装饰器模式与节点流/处理流对应' }
    ],
    refs: [
      { title: 'Buffered Streams (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/io/buffers.html', supports: '用包装惯用法把 unbuffered 流转成 buffered 流：new BufferedReader(new FileReader(...))' },
      { title: 'InputStreamReader (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/InputStreamReader.html', supports: '构造器必须传入 InputStream；官方示例把它包进 BufferedReader' },
      { title: 'I/O Streams (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/io/streams.html', supports: '有些流只是传递数据，另一些会以有用的方式操作和转换数据' }
    ]
  },
  {
    id: 'io-buffer-flush',
    title: '什么是缓冲区？为什么需要 flush()？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:35',
    read: 4,
    hot: false,
    tags: ['缓冲区', 'flush', 'BufferedStream'],
    summary: '缓冲区是一段内存，把多次小读写合并成少量底层调用以减少磁盘/网络开销。flush() 是把缓冲区里还没写出去的数据强制推给底层。',
    sections: [
      { h: '30 秒速答', html: '<p>缓冲区就是一块内存：输入流读满一块再交给程序，输出流攒满一块再写到目标。它解决的是「每次 read/write 都触发系统调用太贵」的问题。</p><p><code>flush()</code> 是不等缓冲区满，主动把已写入但还留在缓冲区的数据推到底层。官方提醒：flush 只保证把字节交给操作系统，不保证真的落到物理磁盘。</p>' },
      { h: '为什么有效', html: '<p>Oracle 教程说，未缓冲 I/O 的每个读写请求都直接交给底层操作系统，常常触发磁盘访问或网络活动，非常昂贵；缓冲输入流从内存 buffer 读，只有 buffer 空了才调原生输入 API；缓冲输出流写进 buffer，满了才调原生输出 API。</p>' },
      { h: '场景与取舍', html: '<ul><li>大文件/高频小读写 → 一定要套缓冲流，收益明显。</li><li>日志、网络协议需要对方立刻看到 → 在关键点调用 <code>flush()</code>，或用 autoflush 的 <code>PrintWriter</code>。</li><li>缓冲区不是越大越好：太大占内存，太小起不到合并效果，8KB 左右是常见起点。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>flush 后数据一定落盘了吗？</strong> 不一定。官方 Javadoc 说只保证传给操作系统，不保证写到物理设备。</li><li><strong>不 flush 会丢数据吗？</strong> 正常 close 会先 flush；异常退出或缓冲区未关闭才可能丢。</li><li><strong>字符流为什么常提 flush？</strong> 因为字符流内部经过缓冲区，写完后不 flush 可能还在内存里。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 flush 当成 fsync——两者保证级别不同。</li><li>只对输入流谈 flush——flush 是输出侧的语义。</li><li>认为所有输出流的 flush 都有实际动作——<code>OutputStream.flush()</code> 默认实现是空的，只有缓冲实现才真正做事。</li></ul>' }
    ],
    sourceHints: [
      { title: 'java io面试题_JavaIO流常见面试题', url: 'https://cloud.tencent.com/developer/article/2089762', note: '公开题集，含「什么是缓冲区、有什么作用」' },
      { title: 'Java IO流面试总结', url: 'https://cloud.tencent.com/developer/article/2094893', note: '公开题集，含字符流经缓冲区与 flush 的说明' }
    ],
    refs: [
      { title: 'Buffered Streams (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/io/buffers.html', supports: '未缓冲 I/O 每个请求直接交给 OS；缓冲流只在 buffer 空/满时调原生 API；flush 的时机与 autoflush' },
      { title: 'OutputStream (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/OutputStream.html', supports: 'flush 只保证字节传给操作系统，不保证写到物理设备；默认实现 do nothing' }
    ]
  },
  {
    id: 'io-read-write-semantics',
    title: 'InputStream 的 read() / read(byte[]) 返回什么？write(byte[], off, len) 三个参数什么含义？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:34',
    read: 5,
    hot: false,
    tags: ['InputStream', 'OutputStream', 'API 语义'],
    summary: 'read() 返回 0～255 的字节或 -1 表示流结束；read(byte[]) 返回实际读入的字节数或 -1。write(b, off, len) 从 b[off] 开始写 len 个字节。',
    sections: [
      { h: '30 秒速答', html: '<p><code>read()</code> 读一个字节，返回 <code>int</code> 范围的 0～255；返回 <code>-1</code> 表示读到流末尾，不是异常。<code>read(byte[] b)</code> 最多读 <code>b.length</code> 个，返回实际读到的个数，末尾同样返回 <code>-1</code>。</p><p><code>write(byte[] b, int off, int len)</code> 中：<code>b</code> 是数据源数组，<code>off</code> 是从数组哪个下标开始，<code>len</code> 是最多写几个；第一个写出的是 <code>b[off]</code>，最后一个是 <code>b[off+len-1]</code>。</p>' },
      { h: '为什么这样定义', html: '<p>用 <code>int</code> 而不是 <code>byte</code> 接收单字节，是为了把 <code>-1</code> 留作流结束标记：byte 只有 -128～127，无法同时表达 0～255 的全部字节值和结束符。</p><p>官方明确：<code>read(byte[], off, len)</code> 会尽量读满 len，但可能读得更少；<code>len == 0</code> 返回 0，流末尾返回 -1。写侧同理，<code>write(int b)</code> 只写低 8 位，高 24 位忽略。</p>' },
      { h: '场景与取舍', html: '<ul><li>逐字节处理（如自定义协议解析）→ <code>read()</code>，但性能差。</li><li>批量拷贝 → <code>read(buffer)</code> 配 <code>write(buffer, 0, n)</code>，注意必须用返回的 n，不能固定写整个数组。</li><li>网络流 → 一次 read 读不满是常态，要循环读到业务需要的长度。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>read 返回 0 是什么意思？</strong> 对 <code>read(byte[])</code> 而言，只有传入数组长度为 0 时才返回 0；不代表流结束。</li><li><strong>available() 能用来判断流是否结束吗？</strong> 不能。官方说它只是「estimate」，用它分配完整缓冲区是错误做法。</li><li><strong>write(int) 传入 300 会写什么？</strong> 只写低 8 位，即 300 &amp; 0xFF = 44。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 <code>-1</code> 当成异常或当成字节值 255。</li><li>写文件时忽略 read 的返回值，直接 <code>write(buf)</code>，导致尾部出现脏数据。</li><li>认为一次 <code>read(byte[])</code> 一定能读满数组——官方明确允许少读。</li></ul>' }
    ],
    sourceHints: [
      { title: 'java IO流面试总结', url: 'https://cloud.tencent.com/developer/article/2094893', note: '公开题集，含 read()/read(byte[]) 与 write 参数含义的原题' }
    ],
    refs: [
      { title: 'InputStream (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/InputStream.html', supports: 'read 返回 0..255 或 -1；read(byte[]) 返回实际字节数；available 只是 estimate' },
      { title: 'OutputStream (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/OutputStream.html', supports: 'write(int) 只写低 8 位；write(b,off,len) 的 b[off] 与 b[off+len-1] 语义' }
    ]
  },
  {
    id: 'io-byte-to-char',
    title: '字节流怎么转字符流？InputStreamReader / OutputStreamWriter 怎么用？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:33',
    read: 4,
    hot: false,
    tags: ['InputStreamReader', 'OutputStreamWriter', '编码'],
    summary: '转换流就是适配器：InputStreamReader 把 InputStream 按指定 charset 解码成 Reader，OutputStreamWriter 把 Writer 按 charset 编码成 OutputStream。',
    sections: [
      { h: '30 秒速答', html: '<p>两个类：</p><ul><li>字节输入转字符输入：<code>new InputStreamReader(inputStream, StandardCharsets.UTF_8)</code></li><li>字符输出转字节输出：<code>new OutputStreamWriter(outputStream, StandardCharsets.UTF_8)</code></li></ul><p>它们本质是适配器——把字节流接口转换成字符流接口，并完成编码/解码。</p>' },
      { h: '为什么需要它', html: '<p>官方说 <code>InputStreamReader</code> 是 bridge from byte streams to character streams，reads bytes and decodes them into characters using a specified charset。不指定 charset 时用平台默认编码，这是可移植性隐患。</p><p>反过来，<code>OutputStreamWriter</code> 把字符编码成字节写给底层输出流。字符流所有文本最终都要经过这一步回到字节。</p>' },
      { h: '场景与取舍', html: '<ul><li>网络请求体是字节流、要按 UTF-8 解成字符串 → InputStreamReader。</li><li>要写文本文件且明确 UTF-8 → OutputStreamWriter，外面再包 BufferedWriter。</li><li>Java 8 的 FileReader/FileWriter 不能指定编码，需要指定编码时必须用转换流自己搭。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>转换流和处理流是什么关系？</strong> 转换流是处理流的一种，负责接口适配与编码转换。</li><li><strong>为什么外层还要包 BufferedReader？</strong> 官方建议 for top efficiency, consider wrapping an InputStreamReader within a BufferedReader，减少 read 次数并能用 <code>readLine()</code>。</li><li><strong>乱码通常出在哪一步？</strong> 编码和解码用了不同 charset，或解码时用了平台默认编码。</li></ul>' },
      { h: '易错点', html: '<ul><li>以为转换流会改变底层数据源——它只是包装。</li><li>只指定输出编码、不指定输入编码，往返依然乱码。</li><li>用 <code>new String(bytes)</code> 依赖默认编码读文本。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java IO面试题', url: 'https://www.bjpowernode.com/tutorial_baseinterviewquestions/202.html', note: '公开题集，含「字节流如何转为字符流」原题' },
      { title: 'java IO流面试总结', url: 'https://cloud.tencent.com/developer/article/2094893', note: '公开题集，含 OutputStreamWriter 转换步骤' }
    ],
    refs: [
      { title: 'InputStreamReader (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/InputStreamReader.html', supports: '字节到字符的桥；可指定 charset；建议包进 BufferedReader 提升效率' },
      { title: 'Buffered Streams (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/io/buffers.html', supports: 'BufferedReader 包 FileReader 的标准包装写法' }
    ]
  },
  {
    id: 'io-close-order',
    title: '多个流包装时怎么关闭？try-with-resources 有什么用？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:32',
    read: 5,
    hot: true,
    tags: ['close', 'try-with-resources', 'AutoCloseable'],
    summary: '关最外层流会逐层关闭被包装的流；更推荐 try-with-resources，它在语句结束时自动关闭资源，且按创建的相反顺序关闭。',
    sections: [
      { h: '30 秒速答', html: '<p>手工关闭时，<strong>关最外层即可</strong>，close 会向内传递；但更推荐 try-with-resources：</p><pre><code>try (FileInputStream in = new FileInputStream(p);\n     BufferedInputStream bin = new BufferedInputStream(in)) {\n  // 使用 bin\n}</code></pre><p>它在块结束时自动关闭资源，且官方明确：<code>close</code> 方法按资源创建的<strong>相反顺序</strong>调用。只要资源实现 <code>AutoCloseable</code>（包括所有 <code>Closeable</code>）就能用。</p>' },
      { h: '为什么比 finally 好', html: '<p>Oracle 教程举了一个反面例子：在 finally 里先 <code>br.close()</code> 再 <code>fr.close()</code>，如果 readLine 抛异常且 br.close 也抛异常，FileReader 就泄漏了。</p><p>try-with-resources 还会做异常抑制：try 块的异常作为主异常抛出，close 抛出的异常被 suppressed，可通过 <code>getSuppressed()</code> 取回，真正的故障原因不会被关闭异常盖掉。</p>' },
      { h: '场景与取舍', html: '<ul><li>Java 7 及以上 → 一律用 try-with-resources，不用手写 finally。</li><li>必须手工关闭时 → 关最外层，且把 close 放进 finally。</li><li>自定义资源类 → 实现 <code>AutoCloseable</code> 就能纳入这套机制。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>内层流要单独关吗？</strong> 不需要，外层 close 会传递；重复关通常也无副作用（关已关闭的流一般没有效果）。</li><li><strong>try-with-resources 可以有 catch/finally 吗？</strong> 可以，且 catch/finally 在资源关闭之后才执行。</li><li><strong>Closeable 和 AutoCloseable 区别？</strong> Closeable 的 close 抛 IOException，AutoCloseable 抛 Exception，前者继承后者。</li></ul>' },
      { h: '易错点', html: '<ul><li>只关内层、漏关外层，缓冲区数据可能没写出。</li><li>在 try 块里 return 后以为资源不会关——恰恰相反，资源一定先关。</li><li>把异常抑制当成异常丢失——它是被存进 suppressed 列表，可以查。</li></ul>' }
    ],
    sourceHints: [
      { title: 'java IO流面试总结', url: 'https://cloud.tencent.com/developer/article/2094893', note: '公开题集，含「多个流互相调用传入是怎么关闭的」原题' }
    ],
    refs: [
      { title: 'The try-with-resources Statement (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/exceptions/tryResourceClose.html', supports: '资源在语句结束时自动关闭；按创建相反顺序调用 close；异常抑制与 getSuppressed' },
      { title: 'InputStream (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/InputStream.html', supports: 'close 实现 Closeable/AutoCloseable；关闭已关闭的流没有效果' },
      { title: 'OutputStream (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/OutputStream.html', supports: 'close 释放资源，已关闭的流不能继续输出' }
    ]
  },
  {
    id: 'io-print-data-streams',
    title: 'PrintStream、BufferedWriter、PrintWriter 有什么区别？DataInputStream / DataOutputStream 用来做什么？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:31',
    read: 5,
    hot: false,
    tags: ['PrintStream', 'PrintWriter', 'DataInputStream'],
    summary: 'PrintStream/PrintWriter 负责格式化打印，PrintWriter 是字符流且支持指定编码；BufferedWriter 只做缓冲；Data 流按固定格式读写基本类型和字符串。',
    sections: [
      { h: '30 秒速答', html: '<ul><li><code>PrintStream</code>：字节打印流，代表是 <code>System.out</code>，能打印各种类型，自动转换。</li><li><code>BufferedWriter</code>：字符缓冲流，只负责批量写出文本，不负责格式化。</li><li><code>PrintWriter</code>：字符打印流，支持 <code>println/printf</code>，可指定 charset，通常比 PrintStream 更适合文本输出。</li><li><code>DataInputStream</code>/<code>DataOutputStream</code>：按机器无关格式读写基本数据类型和 String，常用于固定格式二进制协议。</li></ul>' },
      { h: '为什么分开设计', html: '<p>职责不同：缓冲解决性能，格式化解决表达方便，Data 流解决「类型 + 字节」的可移植表示。组合使用时经常是 <code>new PrintWriter(new BufferedWriter(new OutputStreamWriter(out, UTF_8)))</code>。</p><p>官方教程提到，某些缓冲输出类支持 autoflush；例如 autoflush 的 <code>PrintWriter</code> 在每次调用 <code>println</code> 或 <code>format</code> 时刷新缓冲区。</p>' },
      { h: '场景与取舍', html: '<ul><li>控制台输出、简单调试 → <code>System.out</code>（PrintStream）。</li><li>写文本文件、要控制编码 → <code>PrintWriter</code> + charset。</li><li>只是减少写次数 → <code>BufferedWriter</code>。</li><li>自定义二进制协议、写 int/long/double → Data 流，别手写字节拼接。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>PrintStream 和 PrintWriter 最大区别？</strong> 前者是字节流，后者是字符流；后者能指定编码，前者输出字符串依赖默认编码。</li><li><strong>DataOutputStream 和 ObjectOutputStream 区别？</strong> 前者写基本类型，后者写对象（依赖序列化）。</li><li><strong>System.setOut 是什么技术？</strong> 输出重定向，把标准输出指向另一个 PrintStream。</li></ul>' },
      { h: '易错点', html: '<ul><li>用 Data 流写的数据用普通文本方式读，格式对不上。</li><li>以为 BufferedWriter 自带格式化方法——它没有，格式化是 PrintWriter 的能力。</li><li>用 PrintStream 写中文跨平台出现乱码，却不去检查默认编码。</li></ul>' }
    ],
    sourceHints: [
      { title: 'java io面试题_JavaIO流常见面试题', url: 'https://cloud.tencent.com/developer/article/2089762', note: '公开题集，含 PrintStream/BufferedWriter/PrintWriter 比较' },
      { title: 'java IO流面试总结', url: 'https://cloud.tencent.com/developer/article/2094893', note: '公开题集，含 DataInputStream/DataOutputStream 与输出重定向题目' }
    ],
    refs: [
      { title: 'Buffered Streams (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/io/buffers.html', supports: 'autoflush PrintWriter 在 println/format 时刷新；flush 对所有输出流有效但只对缓冲流有作用' },
      { title: 'OutputStream (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/OutputStream.html', supports: 'OutputStream 实现 Flushable；flush 把缓冲字节推出' }
    ]
  },
  {
    id: 'io-serialization-basics',
    title: '什么是 Java 序列化？如何实现？Serializable 为什么是标记接口？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:30',
    read: 6,
    hot: true,
    tags: ['序列化', 'Serializable', 'ObjectOutputStream'],
    summary: '序列化是把对象状态转成可存储/传输的字节流，反序列化是反过来。类实现 Serializable 即可被序列化；该接口没有方法，只起标记作用。',
    sections: [
      { h: '30 秒速答', html: '<p>序列化：对象 → 字节流，用 <code>ObjectOutputStream.writeObject(obj)</code>；反序列化：字节流 → 对象，用 <code>ObjectInputStream.readObject()</code>。</p><p>一个类想被序列化，实现 <code>Serializable</code> 就行。这个接口没有方法和字段，官方说它 serves only to identify the semantics of being serializable，也就是一个标记。</p>' },
      { h: '为什么这样设计', html: '<p>官方 Javadoc 明确：serializability of a class is enabled by implementing Serializable；不实现的类，其状态不会被序列化或反序列化；可序列化类的所有子类型也可序列化。</p><p>序列化遍历对象图时遇到不支持 Serializable 的对象，会抛 <code>NotSerializableException</code> 并指出类名。因此对象图里的每个成员都要可序列化。</p>' },
      { h: '场景与取舍', html: '<ul><li>把对象存文件、放进缓存、跨网络传输 → 序列化。</li><li>只传少量固定字段且要求跨语言 → 用 JSON/Protobuf，别用 Java 原生序列化。</li><li>需要完全控制格式 → 实现 <code>Externalizable</code> 或写 <code>writeObject/readObject</code>。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>不实现 Serializable 会怎样？</strong> writeObject 抛 NotSerializableException。</li><li><strong>static 字段会被序列化吗？</strong> 不会，序列化只保存对象实例状态。</li><li><strong>父类没实现 Serializable 怎么办？</strong> 子类可序列化，但父类字段要由子类负责保存和恢复，且父类必须有可访问无参构造器。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 Serializable 当成有方法的接口去实现——它没有方法。</li><li>以为序列化会保存类方法和静态变量——它只保存对象状态。</li><li>在对象图里放了不可序列化的成员却没发现，直到运行时抛异常。</li></ul>' }
    ],
    sourceHints: [
      { title: 'java io面试题_JavaIO流常见面试题', url: 'https://cloud.tencent.com/developer/article/2089762', note: '公开题集，含「什么是 Java 序列化，如何实现」原题' },
      { title: 'Java IO面试题', url: 'https://www.bjpowernode.com/tutorial_baseinterviewquestions/202.html', note: '公开题集，含「如何将一个 java 对象序列化到文件里」' }
    ],
    refs: [
      { title: 'Serializable (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/Serializable.html', supports: '实现接口才启用序列化；接口无方法无字段仅作标记；遇到不支持 Serializable 的对象抛 NotSerializableException' },
      { title: 'Java Object Serialization Specification: Class Descriptors', url: 'https://docs.oracle.com/javase/8/docs/platform/serialization/spec/class.html', supports: '序列化形式记录类名、serialVersionUID 与 serializable fields' }
    ]
  },
  {
    id: 'io-transient-suid',
    title: 'transient 关键字的作用？serialVersionUID 有什么用？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:29',
    read: 5,
    hot: true,
    tags: ['transient', 'serialVersionUID', '序列化'],
    summary: 'transient 让字段不参与序列化；serialVersionUID 是序列化版本号，反序列化时版本不一致会抛 InvalidClassException，官方强烈建议显式声明。',
    sections: [
      { h: '30 秒速答', html: '<p><code>transient</code> 标记的实例字段会被排除在序列化之外，反序列化后拿不到原值（通常是类型默认值）。常见用途：密码、令牌、缓存、句柄等不该落盘或无法序列化的字段。</p><p><code>serialVersionUID</code> 是类的序列化版本号。反序列化时若收发双方的版本号不同，抛 <code>InvalidClassException</code>。官方强烈建议所有可序列化类显式声明 <code>private static final long serialVersionUID</code>。</p>' },
      { h: '为什么必须显式声明', html: '<p>官方 Javadoc 说，若不显式声明，序列化运行时会根据类的各种细节计算一个默认值，而这个计算 highly sensitive to class details that may vary depending on compiler implementations，换编译器就可能变，从而在不经意间导致反序列化失败。</p><p>显式声明后，只要版本号一致，字段的小变化可控；版本号不一致就是明确的兼容性信号。</p>' },
      { h: '场景与取舍', html: '<ul><li>敏感字段 → transient，或不使用 Java 原生序列化。</li><li>派生字段（可由其他字段算出来）→ transient，反序列化后重算。</li><li>类结构会演进 → 显式 serialVersionUID，并配合自定义 readObject 处理兼容。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>transient 能修饰类或方法吗？</strong> 不能，它只修饰字段。</li><li><strong>反序列化后 transient 字段是什么值？</strong> 对象被构造出来但字段未被流恢复，所以是类型默认值，如 0、false、null。</li><li><strong>serialVersionUID 改成 1L 就安全吗？</strong> 不是安全，是固定；版本演进时还要自己保证字段兼容。</li></ul>' },
      { h: '易错点', html: '<ul><li>以为 transient 能防逆向——它只是不写进序列化流，不是加密。</li><li>不写 serialVersionUID，在不同 JDK/编译器间出现莫名 InvalidClassException。</li><li>把 static 字段也当 transient 讨论——static 本来就不参与序列化。</li></ul>' }
    ],
    sourceHints: [
      { title: 'java IO流面试总结', url: 'https://cloud.tencent.com/developer/article/2094893', note: '公开题集，含 transient 与 serialVersionUID 两道原题' }
    ],
    refs: [
      { title: 'Serializable (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/io/Serializable.html', supports: 'serialVersionUID 用于校验收发双方类是否兼容；不一致抛 InvalidClassException；强烈建议显式声明' },
      { title: 'Java Object Serialization Specification: Class Descriptors', url: 'https://docs.oracle.com/javase/8/docs/platform/serialization/spec/class.html', supports: 'serialVersionUID 计算基于类名、接口、方法和字段；显式声明固定版本' }
    ]
  },
  {
    id: 'io-bio-nio-aio',
    title: 'BIO、NIO、AIO 有什么区别？同步/异步、阻塞/非阻塞怎么区分？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:28',
    read: 7,
    hot: true,
    tags: ['BIO', 'NIO', 'AIO', 'IO 模型'],
    summary: 'BIO 是同步阻塞、一连接一线程；NIO 是同步非阻塞，靠 Selector 多路复用；AIO 是异步非阻塞，由系统完成后回调通知。',
    sections: [
      { h: '30 秒速答', html: '<p>一句话模型：<strong>BIO 一连接一线程并阻塞等待；NIO 一个线程用 Selector 盯多个连接、就绪了再自己读；AIO 发起读写就返回，内核做完后回调通知。</strong></p><p>概念上：同步/异步看「数据拷贝谁来做」——同步要程序自己读，异步由系统完成后通知；阻塞/非阻塞看「等就绪时线程是否挂起」。BIO 是同步阻塞，NIO 是同步非阻塞，AIO 是异步非阻塞。</p>' },
      { h: '为什么 thread-per-connection 撑不住', html: '<p>BIO 里 <code>accept()</code>、<code>read()</code> 都阻塞，连接数和线程数近似 1:1。连接一多，线程上下文切换和内存开销就成了瓶颈。</p><p>NIO 用 <code>Selector</code>（官方称 multiplexor of SelectableChannel objects）让一个线程监听多个 Channel，只在就绪时处理，线程数可控。AIO 则进一步把整个 IO 操作交给系统：<code>AsynchronousSocketChannel</code> 提供 <code>connect/read/write</code> 的 Future 和 CompletionHandler 两种形式，发起后不用线程守着。</p>' },
      { h: '场景与取舍', html: '<ul><li>连接少、逻辑简单 → BIO，代码最好写。</li><li>高并发、连接多但单个请求数据量小（IM、网关、RPC）→ NIO，业界最主流。</li><li>长耗时、确实需要异步回调的平台 → AIO；Linux 下要清楚其底层限制。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>NIO 是异步吗？</strong> 不是。NIO 是同步非阻塞＋多路复用，数据就绪后仍由应用线程自己 read。</li><li><strong>AIO 一定比 NIO 快吗？</strong> 不一定。要看平台实现和场景；AIO 的编程模型更复杂。</li><li><strong>什么是 IO 多路复用？</strong> 用一个线程/进程同时监听多个文件描述符，哪个就绪就处理哪个，底层是 select/poll/epoll。</li></ul>' },
      { h: '易错点', html: '<ul><li>把「非阻塞」等同于「异步」——NIO 非阻塞但仍是同步。</li><li>说 AIO 在 Linux 上底层是完全原生异步 socket IO——这点需要按平台核实，不能想当然。</li><li>只背「BIO 阻塞、NIO 非阻塞、AIO 异步」却不讲线程模型和就绪通知，分数有限。</li></ul>' }
    ],
    sourceHints: [
      { title: 'BIO、NIO 和 AIO 的区别?', url: 'https://devpress.csdn.net/v1/article/detail/151895549', note: '公开题集，明确「面试官问 BIO/NIO/AIO 区别」' },
      { title: 'Java 社招面试硬核题：BIO、NIO、AIO 背后的高并发原理', url: 'https://www.51cto.com/article/861201.html', note: '公开面经文章，含「最本质的区别是什么」追问' }
    ],
    refs: [
      { title: 'Selector (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/nio/channels/Selector.html', supports: 'Selector 是 SelectableChannel 的多路复用器；select() 阻塞直到至少一个通道就绪' },
      { title: 'AsynchronousSocketChannel (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/nio/channels/AsynchronousSocketChannel.html', supports: '异步面向流的 socket 通道；connect/read/write 提供 Future 与 CompletionHandler 两种形式' },
      { title: 'epoll(7) - Linux manual page', url: 'https://man7.org/linux/man-pages/man7/epoll.7.html', supports: 'epoll 监控多个文件描述符是否可进行 IO，可水平/边缘触发，适合大量 fd' }
    ]
  },
  {
    id: 'io-nio-three-components',
    title: 'NIO 三大核心组件 Channel、Buffer、Selector 分别做什么？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:27',
    read: 6,
    hot: true,
    tags: ['NIO', 'Channel', 'Buffer', 'Selector'],
    summary: 'Channel 是双向通道替代单向流，Buffer 是数据容器、所有读写都经过它，Selector 是多路复用器，一个线程可监听多个 Channel 的就绪事件。',
    sections: [
      { h: '30 秒速答', html: '<p>三个角色：</p><ul><li><strong>Channel</strong>：通道，类似传统 IO 的 Socket，但双向可读可写，如 <code>SocketChannel</code>、<code>FileChannel</code>。</li><li><strong>Buffer</strong>：缓冲区，数据必须在 Channel 和 Buffer 之间流动，如 <code>ByteBuffer</code>。</li><li><strong>Selector</strong>：多路复用器，一个线程注册多个 Channel，<code>select()</code> 阻塞直到有通道就绪。</li></ul><p>三者关系：Channel 注册到 Selector，数据进出 Channel 都要经过 Buffer。</p>' },
      { h: '为什么这样设计', html: '<p>传统流是单向的、按字节逐个处理；NIO 改为面向块：官方 <code>Buffer</code> 是一个「container for data of a specific primitive type」，Channel 把成块数据在通道和 Buffer 之间搬。</p><p><code>Selector</code> 官方定义为 multiplexor of SelectableChannel objects，维护 key set、selected-key set 和 cancelled-key set。<code>select()</code> 是阻塞的，直到至少一个通道就绪、wakeup 被调用或线程被中断。</p>' },
      { h: '场景与取舍', html: '<ul><li>文件大块传输 → <code>FileChannel</code> + <code>ByteBuffer</code>，可用 <code>transferTo</code> 走零拷贝。</li><li>高并发网络 → <code>SocketChannel</code> + <code>Selector</code>，单线程管理多连接。</li><li>简单小文件读写 → 传统 IO 够了，NIO 的状态机复杂度不划算。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>Selector 底层是什么？</strong> 由 SelectorProvider 提供，Linux 下通常是 epoll，Windows 下是 IOCP 等，由 JVM 封装。</li><li><strong>一个 Channel 能注册多个 Selector 吗？</strong> 不能，一个 Channel 只能注册到一个 Selector（由 SelectionKey 表示注册关系）。</li><li><strong>Buffer 为什么要 flip？</strong> 写模式切读模式，把 limit 设为当前 position、position 归零，否则读不到刚写进去的数据。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 Channel 当成一个可以直接 read(byte[]) 的流——必须通过 Buffer。</li><li>忘记 flip 就读，得到的都是没数据的位置。</li><li>以为 Selector 自己处理数据——它只告诉你谁就绪，真正的读写还是应用线程做。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java 中 NIO 常见面试题怎么高效回答', url: 'https://m.php.cn/faq/3412426.html', note: '公开题集，含 NIO 三大组件作用与「Selector 怎么单线程管上万连接」' },
      { title: '详解 BIO / NIO / AIO', url: 'https://openeuler.csdn.net/6ab0d9fd05257b08571200e7.html', note: '公开文章，列出 Channel/Buffer/Selector 三大核心组件' }
    ],
    refs: [
      { title: 'Buffer (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/nio/Buffer.html', supports: 'Buffer 是特定基本类型数据的容器；capacity/limit/position 定义；flip 与 clear 语义' },
      { title: 'Selector (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/nio/channels/Selector.html', supports: 'Selector 是 SelectableChannel 多路复用器；三组 key set；select() 阻塞直到通道就绪' },
      { title: 'I/O Streams (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/io/streams.html', supports: '传统流模型是 a sequence of data，与 NIO 的块式 Buffer 形成对照' }
    ]
  },
  {
    id: 'io-buffer-pointers',
    title: 'Buffer 的 position / limit / capacity 是什么？flip()、clear()、compact() 怎么配合？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:26',
    read: 5,
    hot: true,
    tags: ['Buffer', 'flip', 'compact', 'NIO'],
    summary: 'capacity 是总容量，limit 是读写边界，position 是当前位置，恒有 0 ≤ mark ≤ position ≤ limit ≤ capacity。flip 切读模式，clear 切写模式但不擦数据，compact 保留未读数据。',
    sections: [
      { h: '30 秒速答', html: '<p>三个指针：</p><ul><li><code>capacity</code>：缓冲区总容量，创建后不变。</li><li><code>limit</code>：当前可读/写的上界，第一个不该读写的元素下标。</li><li><code>position</code>：下一个要读或写的位置。</li></ul><p>恒等式：<code>0 &lt;= mark &lt;= position &lt;= limit &lt;= capacity</code>。</p><p><code>flip()</code>：limit = 当前 position，position = 0，<strong>写模式切读模式</strong>。<code>clear()</code>：position = 0，limit = capacity，<strong>读模式切写模式</strong>，但不擦数据。<code>compact()</code>：把未读数据移到缓冲区开头，position 放到它们后面，limit = capacity，适合边读边写。</p>' },
      { h: '为什么要有这些状态', html: '<p>官方 Javadoc 说得很直白：flip makes a buffer ready for a new sequence of channel-write or relative get operations；clear makes a buffer ready for a new sequence of channel-read or relative put operations。</p><p>也就是说同一块内存要在「往里写」和「往外读」之间反复切换，靠三个指针标记当前边界，而不是靠两个数组来回拷贝。</p>' },
      { h: '场景与取舍', html: '<ul><li>写满后一次性读 → write → <code>flip()</code> → read → <code>clear()</code>。</li><li>只读了一部分还要继续写，且未读数据要留着 → <code>compact()</code>。</li><li>想重读已写数据 → <code>rewind()</code>：limit 不变，position 归零。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>clear() 会清空数据吗？</strong> 不会。官方明确说 it does not actually erase the data，只是指针复位。</li><li><strong>flip 后 limit 变小的意义？</strong> 让读操作只覆盖刚写进去的有效区间，不会读到后面的旧数据。</li><li><strong>remaining() 是什么？</strong> limit - position，表示当前还能读/写的元素数。</li></ul>' },
      { h: '易错点', html: '<ul><li>写完直接读，忘了 flip，结果读不到数据。</li><li>读完继续写却用 flip 而不是 clear，导致写不进去或覆盖错误。</li><li>以为 compact 会丢弃未读数据——它的目的是保留未读数据。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java面试必问：BIO、NIO、AIO三种I/O模型详解与实战', url: 'https://blog.csdn.net/weixin_31188927/article/details/167294317', note: '公开题集，含 position/limit/capacity 与 flip/clear/compact 题目' }
    ],
    refs: [
      { title: 'Buffer (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/nio/Buffer.html', supports: 'capacity/limit/position 定义；0<=mark<=position<=limit<=capacity；flip/clear/rewind 语义；clear 不擦除数据' }
    ]
  },
  {
    id: 'io-multiplexing-select-poll-epoll',
    title: 'select、poll、epoll 有什么区别？epoll 的 LT 和 ET 是什么？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:25',
    read: 7,
    hot: true,
    tags: ['select', 'poll', 'epoll', '多路复用'],
    summary: 'select 用固定大小 fd_set 且需全量遍历；poll 改用 pollfd 数组突破 1024 限制但仍遍历；epoll 在内核维护 interest list 与 ready list，事件驱动、只返回就绪 fd，支持 LT/ET。',
    sections: [
      { h: '30 秒速答', html: '<p>三者都是「一个线程盯多个 fd」的多路复用机制：</p><ul><li><code>select</code>：fd_set 位图，受 FD_SETSIZE=1024 限制；每次把集合拷进内核、内核遍历、再拷回用户态还要遍历。</li><li><code>poll</code>：用 pollfd 数组，突破 1024 限制，但仍要全量遍历、反复拷贝。</li><li><code>epoll</code>：内核维护 interest list 和 ready list，通过回调把就绪 fd 放进 ready list，调用 epoll_wait 只返回就绪的，规模上去后优势明显。</li></ul><p><strong>LT（水平触发，默认）</strong>：有数据就一直通知；<strong>ET（边缘触发）</strong>：只在状态变化时通知一次，所以必须配非阻塞 fd，并一直读写到 EAGAIN。</p>' },
      { h: '为什么 epoll 更适合高并发', html: '<p>man7 明确说 select 只能监控小于 FD_SETSIZE（1024）的 fd，并建议现代应用改用 poll 或 epoll。poll 只是把位图换成 pollfd 数组，仍要遍历。</p><p>epoll(7) 说它 scales well to large numbers of watched file descriptors，内核里用 interest list 和 ready list 两个结构，ready list 由内核在 IO 活动时动态填充，epoll_wait 相当于从 ready list 取事件。</p>' },
      { h: '场景与取舍', html: '<ul><li>跨平台、连接少 → select/poll，代码简单、移植性好。</li><li>Linux 高并发、大量空闲连接 → epoll，避免每次全量扫描。</li><li>用 ET 模式 → 必须非阻塞 fd，且循环读写到 EAGAIN，否则会漏事件。</li><li>连接少且都很活跃 → select/poll 的简单遍历未必比 epoll 差，不要迷信「epoll 永远更快」。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>epoll 为什么没有 1024 限制？</strong> 它在内核用红黑树维护监控的 fd，上限是进程可打开的最大 fd 数。</li><li><strong>ET 模式为什么必须非阻塞？</strong> man7 明确要求 EPOLLET 配非阻塞 fd，否则一次阻塞读写会starve 掉处理其他 fd 的任务。</li><li><strong>Java Selector 对应哪个？</strong> 由 SelectorProvider 决定，Linux 通常是 epoll，Windows 通常是 IOCP。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 select 的 1024 限制说成所有实现都一样——这是 FD_SETSIZE 的默认值， man 页明确说这个限制不会改变。</li><li>说 epoll 完全零拷贝——它减少的是每次传整个 fd 集合的拷贝，不等于整个 IO 路径零拷贝。</li><li>ET 模式下读一次就结束，导致数据留在缓冲区却再也收不到通知。</li></ul>' }
    ],
    sourceHints: [
      { title: '腾讯提前批二面，上难度了（Java 后端面经）', url: 'http://mp.weixin.qq.com/s?__biz=MzUxODAzNDg4NQ==&mid=2247540359&idx=1&sn=591868d737f480682728495496a78c7b', note: '公开面经，明确包含 select/poll/epoll 区别追问' },
      { title: '网络与操作系统篇 · Java 架构师面试备考文档', url: 'https://devpress.csdn.net/v1/article/detail/163971091', note: '公开题集，含 select/poll/epoll 区别与 LT/ET' }
    ],
    refs: [
      { title: 'select(2) - Linux manual page', url: 'https://man7.org/linux/man-pages/man2/select.2.html', supports: 'select 监控多个 fd 直到就绪；FD_SETSIZE 1024 限制且不会改变；建议改用 poll/epoll' },
      { title: 'poll(2) - Linux manual page', url: 'https://man7.org/linux/man-pages/man2/poll.2.html', supports: 'poll 与 select 做类似任务，用 pollfd 数组；epoll 提供超出 poll 的能力' },
      { title: 'epoll(7) - Linux manual page', url: 'https://man7.org/linux/man-pages/man7/epoll.7.html', supports: 'interest list/ready list；scale to large numbers of watched fds；LT 与 ET 定义；ET 必须非阻塞并读到 EAGAIN' }
    ]
  },
  {
    id: 'io-zero-copy',
    title: '零拷贝是什么？transferTo() / sendfile 省了哪几次拷贝？Kafka 为什么快？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:24',
    read: 6,
    hot: true,
    tags: ['零拷贝', 'transferTo', 'sendfile', 'Kafka'],
    summary: '零拷贝的核心是避免内核态与用户态之间来回搬数据：Linux sendfile 让数据从文件页缓存直接进 socket，Java 对应 FileChannel.transferTo()。',
    sections: [
      { h: '30 秒速答', html: '<p>传统 read + write 发文件：磁盘 → 内核缓冲区 → 用户缓冲区 → socket 缓冲区 → 网卡，中间有两次 CPU 拷贝发生在内核态与用户态之间，还伴随多次上下文切换。</p><p>零拷贝用 <code>sendfile</code> 这类系统调用把数据直接在内核里从文件描述符搬到目标描述符，跳过用户空间。Java 里对应 <code>FileChannel.transferTo()</code>。官方说它可能远比「读循环再写循环」高效，许多操作系统能直接从文件系统缓存传给目标 channel 而不复制。</p>' },
      { h: '为什么快', html: '<p>man7 的 sendfile(2) 原文：copies data between one file descriptor and another；Because this copying is done within the kernel, sendfile() is more efficient than the combination of read(2) and write(2), which would require transferring data to and from user space。</p><p>省掉的是用户态那一段往返：少一次内核→用户、少一次用户→内核，同时减少上下文切换。注意 man 页也说明 sendfile 可能少于请求字节数，调用方要准备重试。</p>' },
      { h: '场景与取舍', html: '<ul><li>静态资源服务、大文件下载、日志归档 → 高吞吐传输，零拷贝收益明显。</li><li>需要在传输前修改数据（压缩、加密、加协议头）→ 数据必须进用户态，零拷贝用不上全程。</li><li>Kafka 等高吞吐中间件在批量传输文件段时利用这套机制，这是它快的因素之一，但不是唯一因素。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>transferTo 一定零拷贝吗？</strong> 不一定。官方说 an invocation may or may not transfer all of the requested bytes；具体取决于通道性质和状态，平台不支持时可能退化为普通拷贝。</li><li><strong>零拷贝是 0 次拷贝吗？</strong> 不是。通常指省掉用户态与内核态之间的 CPU 拷贝，DMA 搬运仍然存在。</li><li><strong>和 mmap 有什么关系？</strong> mmap 把文件映射到进程地址空间，也能减少拷贝；sendfile 是更进一步的专用系统调用。</li></ul>' },
      { h: '易错点', html: '<ul><li>说零拷贝等于完全不拷贝——这是最常见的概念错误。</li><li>认为一次 transferTo 就能发完整个大文件——要处理返回值并循环。</li><li>把 Kafka 快全部归因于零拷贝，忽略批处理、页缓存、顺序 IO 等因素。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java 中 NIO 常见面试题怎么高效回答', url: 'https://m.php.cn/faq/3412426.html', note: '公开题集，含「零拷贝是什么、transferTo 真没拷贝吗」陷阱题' },
      { title: '腾讯提前批二面，上难度了（Java 后端面经）', url: 'http://mp.weixin.qq.com/s?__biz=MzUxODAzNDg4NQ==&mid=2247540359&idx=1&sn=591868d737f480682728495496a78c7b', note: '公开面经，含「零拷贝是什么意思？哪里用到了」及 Kafka 追问' }
    ],
    refs: [
      { title: 'FileChannel (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/nio/channels/FileChannel.html', supports: 'transferTo 可能远比简单读写循环高效；操作系统可直接从文件系统缓存传输而不复制；不保证一次传完' },
      { title: 'sendfile(2) - Linux manual page', url: 'https://man7.org/linux/man-pages/man2/sendfile.2.html', supports: '内核内拷贝，比 read+write 高效；可能少于请求字节数需重试' }
    ]
  },
  {
    id: 'io-netty-why-nio',
    title: '为什么 Netty 用 NIO 而不是 AIO？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:23',
    read: 6,
    hot: false,
    tags: ['Netty', 'NIO', 'AIO', 'Reactor'],
    summary: 'Netty 基于 NIO 的事件驱动 Reactor 模型，成熟、跨平台、可控；AIO 编程模型更重，且在 Linux 上 socket 异步能力长期受限，工程收益并不稳定。',
    sections: [
      { h: '30 秒速答', html: '<p>别答成「AIO 比 NIO 新所以更好」。关键三点：<strong>① Netty 的核心是事件驱动 + 多路复用 + 少量线程处理大量连接，NIO/Selector 正好提供这套能力；② AIO 把异步交给系统回调，模型更复杂，且在 Linux 上 socket 侧的原生异步支持有限；③ 一个成熟网络框架的竞争力在线程模型、ByteBuf、编解码、粘包拆包、心跳等工程能力，不只在 IO API。</strong></p>' },
      { h: '为什么这么选', html: '<p>Java NIO 用 <code>Selector</code> 做多路复用，官方定义它是 SelectableChannel 的 multiplexor，<code>select()</code> 会阻塞直到至少一个通道就绪。这正好支撑 Reactor：事件来了再处理，线程不空转。</p><p>AIO 侧，<code>AsynchronousSocketChannel</code> 提供 Future 和 CompletionHandler，发起读写后不用线程等待。但异步回调把程序拆成更多状态，调试与背压处理更难；结合 Linux 平台能力，工程上未必换来对应收益。</p>' },
      { h: '场景与取舍', html: '<ul><li>要跨平台的通用高并发网络框架 → NIO 模型更稳。</li><li>特定平台且确实有原生异步 IO 支持、业务又是长耗时操作 → 可考虑 AIO。</li><li>需要精细控制内存和事件循环 → Netty 的 NIO 基础上还有 ByteBuf 池化、无锁串行等优化。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>Netty 是同步还是异步？</strong> 从 Java IO 模型看底层是 NIO（同步非阻塞＋多路复用）；从使用方看 API 是异步事件驱动的，两者不矛盾。</li><li><strong>Reactor 和 Proactor 区别？</strong> Reactor 是就绪通知后应用自己读；Proactor 是系统做完 IO 再回调。</li><li><strong>Netty 解决了哪些 NIO 原生痛点？</strong> 粘包拆包、ByteBuf 内存管理、Pipeline、事件循环线程模型、异常与连接管理。</li></ul>' },
      { h: '易错点', html: '<ul><li>把「异步框架」直接等同于「底层用 AIO」。</li><li>说 AIO 一定比 NIO 快——平台相关，且复杂度也是成本。</li><li>只讲 API 差异，不讲线程模型和工程问题，答不到面试官想听的点。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java 社招面试硬核题：BIO、NIO、AIO 背后的高并发原理', url: 'https://www.51cto.com/article/861201.html', note: '公开面经文章，含明确追问「为什么 Netty 更喜欢 NIO」' }
    ],
    refs: [
      { title: 'Selector (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/nio/channels/Selector.html', supports: 'Selector 多路复用与就绪事件机制，是 NIO 事件驱动的基础' },
      { title: 'AsynchronousSocketChannel (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/nio/channels/AsynchronousSocketChannel.html', supports: 'AIO 通道提供 Future 与 CompletionHandler，发起后由完成回调通知' },
      { title: 'epoll(7) - Linux manual page', url: 'https://man7.org/linux/man-pages/man7/epoll.7.html', supports: 'Linux 下 epoll 是就绪通知机制，支持大量 fd，说明平台能力边界' }
    ]
  },
  {
    id: 'io-java-high-concurrency',
    title: 'Java 怎么实现网络 IO 高并发编程？',
    category: 'IO流',
    date: '2026-12-01',
    time: '22:22',
    read: 6,
    hot: true,
    tags: ['高并发', 'NIO', 'Reactor', 'Netty'],
    summary: '核心思路是 BIO 的一连接一线程换成 NIO 的多路复用：少数事件循环线程监听大量 Channel，就绪才处理；工程上用 Netty 的 Reactor 模型最省事。',
    sections: [
      { h: '30 秒速答', html: '<p>三层答法：</p><ol><li><strong>模型选择</strong>：放弃 BIO 的一连接一线程，用 NIO 的 <code>Selector</code> + <code>Channel</code> + <code>Buffer</code>，一个线程管多个连接。</li><li><strong>线程模型</strong>：用 Reactor——一个或少量 EventLoop 负责 accept/read/write，耗时的编解码和业务处理丢到业务线程池，避免阻塞事件循环。</li><li><strong>工程落地</strong>：直接用 Netty，它已经解决粘包拆包、ByteBuf 池化、心跳、Pipeline、背压等问题。</li></ol>' },
      { h: '为什么这样能扛住', html: '<p>BIO 的瓶颈在线程数随连接数线性增长；NIO 的 <code>Selector</code> 让线程只在「有事件」时工作，<code>select()</code> 阻塞期间不消耗 CPU。</p><p>但事件循环里绝不能放阻塞操作。一个连接上的慢操作会卡住整个 Selector 上的所有连接，所以要把业务流程剥离到线程池，并做背压与限流。</p>' },
      { h: '场景与取舍', html: '<ul><li>连接数少、请求简单 → BIO 就够，别过度设计。</li><li>大量长连接、单包小（IM、网关、RPC）→ NIO + Reactor 最合适。</li><li>从零写 → 用 Netty；自己手写 NIO 状态机容易踩粘包、半包、Selector 空轮询等坑。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>什么是 C10K 问题？</strong> 单机同时维持一万连接，BIO 的线程模型撑不住，需要多路复用。</li><li><strong>粘包/半包怎么处理？</strong> 定长帧、长度字段 + 内容、分隔符；Netty 提供对应解码器。</li><li><strong>EventLoop 线程数怎么定？</strong> 通常接近 CPU 核数或略多，关键是别在事件循环里做阻塞任务。</li></ul>' },
      { h: '易错点', html: '<ul><li>以为用了 NIO 就自动高并发——在事件循环里写数据库同步调用会直接把吞吐打回原形。</li><li>说 NIO 是非阻塞所以不会卡——Selector 上任一连接的处理逻辑阻塞，全体连接都受影响。</li><li>忽略背压，导致读写速度不匹配时内存被撑爆。</li></ul>' }
    ],
    sourceHints: [
      { title: '腾讯提前批二面，上难度了（Java 后端面经）', url: 'http://mp.weixin.qq.com/s?__biz=MzUxODAzNDg4NQ==&mid=2247540359&idx=1&sn=591868d737f480682728495496a78c7b', note: '公开面经，含「Java 怎么实现网络 IO 高并发编程」原题' }
    ],
    refs: [
      { title: 'Selector (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/nio/channels/Selector.html', supports: '多路复用器；select() 阻塞直到通道就绪，是单线程管理多连接的基础' },
      { title: 'epoll(7) - Linux manual page', url: 'https://man7.org/linux/man-pages/man7/epoll.7.html', supports: 'Linux 下可监控大量 fd，支持 LT/ET，是高并发服务端的底层机制' },
      { title: 'Buffered Streams (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/io/buffers.html', supports: '缓冲减少昂贵底层调用，是提升 IO 效率的通用手段' }
    ]
  },
  {
    id: 'thread-states-six',
    title: 'Java 线程有哪几种状态？生命周期怎么走？',
    category: '并发',
    date: '2026-12-01',
    time: '22:40',
    read: 4,
    hot: true,
    tags: ['线程状态', 'Thread.State', '生命周期'],
    summary: '官方只有 6 种状态：NEW、RUNNABLE、BLOCKED、WAITING、TIMED_WAITING、TERMINATED。注意官方没有「运行态 / 就绪态」的拆分，RUNNABLE 就包含了正在执行和等待 CPU 两种情况。',
    sections: [
      { h: '30 秒速答', html: '<p>Java 线程状态由 <code>Thread.State</code> 枚举定义，一共 <strong>6 种</strong>：</p><ol><li><code>NEW</code>：new 了还没 start。</li><li><code>RUNNABLE</code>：在 JVM 中执行，可能正在跑，也可能在等 CPU 时间片。</li><li><code>BLOCKED</code>：在等进入 synchronized 块/方法的监视器锁。</li><li><code>WAITING</code>：无限期等别的线程做特定动作（wait / join / park 无超时）。</li><li><code>TIMED_WAITING</code>：带超时的等待（sleep、带超时的 wait / join / park）。</li><li><code>TERMINATED</code>：run 执行完或异常退出。</li></ol><p>生命周期就是 <code>NEW → RUNNABLE →（BLOCKED / WAITING / TIMED_WAITING）→ RUNNABLE → TERMINATED</code>，终结态不可回头。</p>' },
      { h: '为什么这样答', html: '<p>Javadoc 明确写：线程在任意时刻<strong>只能处于一种状态</strong>，且这些是 JVM 状态，<strong>不反映操作系统线程状态</strong>。这一句能帮你挡住两个坑：</p><ul><li>教科书常画「新建 / 就绪 / 运行 / 阻塞 / 死亡」五态，那是通用模型，Java 把「就绪 + 运行」合并成了一个 <code>RUNNABLE</code>。</li><li>操作系统层面的「阻塞」「睡眠」不能生搬硬套成 Java 状态，比如 D 状态 I/O 阻塞在 Java 侧看仍是 <code>RUNNABLE</code>。</li></ul>' },
      { h: '场景与取舍', html: '<p>这题的价值在排查线上问题：<code>jstack</code> 里看到大量 <code>BLOCKED</code>，说明锁竞争激烈；看到 <code>WAITING</code> 卡在 <code>park</code>，多半是线程池空闲或锁/同步工具在等；看到 <code>RUNNABLE</code> 但 CPU 不高，可能是等 I/O 或在自旋。</p>' },
      { h: '高频追问', html: '<ul><li><strong>线程有几种状态？六态还是五态？</strong> 以 JDK 的 <code>Thread.State</code> 为准，答 6 种，并说明 RUNNABLE 合并了就绪与运行。</li><li><strong>调用 wait() 后是什么状态？</strong> 无超时是 <code>WAITING</code>，带超时是 <code>TIMED_WAITING</code>；被 notify 后重新抢锁失败会进 <code>BLOCKED</code>。</li><li><strong>sleep() 是什么状态？</strong> <code>TIMED_WAITING</code>。</li></ul>' },
      { h: '易错点', html: '<ul><li>答成 5 种或 7 种——额外加「运行中 RUNNING」是网上常见错误，官方枚举里没有。</li><li>把 <code>BLOCKED</code> 说成「等任何资源」——官方定义只针对<strong>监视器锁</strong>，等 I/O 不是 BLOCKED。</li><li>把 JVM 状态和 OS 状态混为一谈。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java并发常见面试题总结（上） - JavaGuide', url: 'https://javaguide.cn/java/concurrent/java-concurrent-questions-01', note: '公开题集，含「线程的几种状态」原题与 sleep/wait 对比' },
      { title: 'Java 多线程高频八股文：从线程创建到线程池 - CSDN openEuler', url: 'https://openeuler.csdn.net/69f771360a2f6a37c5a7b0ac.html', note: '公开题集，列出线程状态这一基础题' }
    ],
    refs: [
      { title: 'Thread.State (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Thread.State.html', supports: '六种状态的官方定义；一个时刻只能处于一种状态；是 JVM 状态，不反映 OS 线程状态' }
    ]
  },
  {
    id: 'thread-start-vs-run',
    title: 'start() 和 run() 有什么区别？直接调用 run() 会怎样？',
    category: '并发',
    date: '2026-12-01',
    time: '22:41',
    read: 3,
    hot: true,
    tags: ['线程基础', 'start', 'run'],
    summary: 'start() 才会真正启动新线程，随后 JVM 自动回调 run()；直接调 run() 只是普通方法调用，不会产生新线程，代码在调用者线程里同步执行。一个线程对象只能 start 一次。',
    sections: [
      { h: '30 秒速答', html: '<p>两点必答：</p><ol><li><code>start()</code> 让线程开始执行，JVM 会去调用该线程的 <code>run()</code> 方法；<strong>直接调 <code>run()</code> 只是普通方法调用</strong>，不会开启新线程，代码在当前线程同步跑完。</li><li>一个线程对象<strong>只能 start 一次</strong>，第二次抛 <code>IllegalThreadStateException</code>。</li></ol>' },
      { h: '为什么', html: '<p>Thread 的 Javadoc 把这两件事分得很清楚：<code>start()</code> 的职责是「让这个线程开始执行，JVM 调用它的 run 方法」；而 <code>run()</code> 只是承载线程要执行的逻辑体。也就是说 <code>run()</code> 是回调方法，不是启动入口。</p><p>从状态机看，调用 <code>start()</code> 才让线程从 <code>NEW</code> 进入 <code>RUNNABLE</code>；直接调 <code>run()</code> 时线程状态根本没变。</p>' },
      { h: '场景与取舍', html: '<p>实际写法上，一般用 <code>Runnable</code> / <code>Callable</code> 交给线程池，而不是手动 <code>new Thread().start()</code>——线程池能复用线程、限制并发度、统一命名和异常处理。需要返回值的用 <code>Callable</code>，这也是和 <code>Runnable</code> 的常见连带追问。</p>' },
      { h: '高频追问', html: '<ul><li><strong>创建线程有几种方式？</strong> 继承 Thread、实现 Runnable、实现 Callable（配合 FutureTask）、用线程池；前三种本质上都是重写/传入线程体。</li><li><strong>为什么推荐实现 Runnable 而不是继承 Thread？</strong> Java 单继承，实现接口更灵活；任务与线程解耦，可被线程池复用。</li><li><strong>start 两次会怎样？</strong> 抛 <code>IllegalThreadStateException</code>，官方明确「never legal to start a thread more than once」。</li></ul>' },
      { h: '易错点', html: '<ul><li>以为「调了 run 就是多线程」——这是这题最经典的翻车点。</li><li>以为 start() 后线程立即执行——实际是进入可执行状态，何时运行由调度器决定。</li><li>重复 start 同一个 Thread 对象。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java 多线程高频八股文：从线程创建到线程池 - CSDN openEuler', url: 'https://openeuler.csdn.net/69f771360a2f6a37c5a7b0ac.html', note: '公开题集，含 start() 与 run() 区别原题' },
      { title: 'java高频面试题（2025最新） - 魔乐社区', url: 'https://modelers.csdn.net/69a50a637bbde9200b9ac9f2.html', note: '公开题集，含线程创建方式与 start/run 对比' }
    ],
    refs: [
      { title: 'Thread (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Thread.html', supports: 'start() 使线程开始执行、JVM 调用 run()；明确「never legal to start a thread more than once」' }
    ]
  },
  {
    id: 'sleep-wait-join-yield',
    title: 'sleep()、wait()、join()、yield() 有什么区别？',
    category: '并发',
    date: '2026-12-01',
    time: '22:42',
    read: 5,
    hot: true,
    tags: ['线程方法', '锁', '协作'],
    summary: '最核心的一条：sleep 不释放锁，wait 释放锁。sleep 属 Thread 且不释放监视器；wait 属 Object、必须在同步块内、释放监视器并进等待集；join 等目标线程结束；yield 只是给调度器的让步提示。',
    sections: [
      { h: '30 秒速答', html: '<p>先背对比骨架：</p><ul><li><strong>归属</strong>：<code>sleep</code>/<code>join</code>/<code>yield</code> 是 <code>Thread</code> 的方法，<code>wait</code> 是 <code>Object</code> 的方法。</li><li><strong>锁</strong>：<code>sleep</code> 不释放锁（官方原话「does not lose ownership of any monitors」），<code>wait</code> 释放当前对象的监视器。</li><li><strong>用途</strong>：sleep 单纯暂停执行；wait 用于线程间通信；join 等待另一个线程结束；yield 只是「我愿意让出 CPU」的提示，不保证真的让出。</li><li><strong>状态</strong>：sleep 与带超时的 wait/join 进 <code>TIMED_WAITING</code>；无超时的 wait/join 进 <code>WAITING</code>。</li></ul>' },
      { h: '为什么', html: '<p><code>wait</code> 之所以释放锁，是因为它的语义是「等一个条件成立」，条件要被别的线程修改——如果自己抱着锁不放，别人根本改不了，所以必须先进入对象的 wait set 并放弃监视器。</p><p>官方还特别提醒：<code>wait</code> 可能发生<strong>虚假唤醒</strong>（spurious wakeup），所以必须放在检查条件的循环里：</p><p><code>synchronized (obj) { while (条件不成立) obj.wait(); }</code></p><p>这是 wait 的标准写法，也是面试官爱追问的点。</p>' },
      { h: '场景与取舍', html: '<ul><li>只是想让当前线程暂停一会儿 → <code>Thread.sleep(ms)</code>，不释放锁。</li><li>等某个条件、需要被唤醒 → <code>wait/notify</code> 或更推荐的 <code>Condition</code>、<code>CountDownLatch</code>。</li><li>等某线程跑完再汇总 → <code>join()</code>，底层就是 <code>wait</code> 循环判断线程是否存活。</li><li>不要用 <code>yield()</code> 做同步控制，它只是提示，JVM 可以忽略。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>wait() 用完后怎么正确唤醒？</strong> <code>notify()</code> 唤醒一个、<code>notifyAll()</code> 唤醒全部；被唤醒后要重新抢锁才能继续执行，且通常优先用 notifyAll 避免信号丢失。</li><li><strong>sleep 会释放锁吗？</strong> 不会，只让出 CPU 使用权；这正是它和 wait 最大的区别。</li><li><strong>wait 为什么必须在同步块里调用？</strong> 因为它必须先持有该对象的监视器，否则抛 <code>IllegalMonitorStateException</code>。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 sleep 和 wait 的锁行为说反，这是最高频翻车点。</li><li>用 <code>if</code> 而不是 <code>while</code> 包 wait，忽略虚假唤醒。</li><li>以为 <code>yield()</code> 能强制切换线程——官方只说它是「a hint to the scheduler」。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java并发常见面试题总结（上） - JavaGuide', url: 'https://javaguide.cn/java/concurrent/java-concurrent-questions-01', note: '公开题集，含 sleep() 与 wait() 对比原题' },
      { title: 'Java并发高频面试题（2026最新版） - CSDN DevPress', url: 'https://devpress.csdn.net/v1/article/detail/153731425', note: '公开题集，含 sleep/wait/join/yield 区别原题' }
    ],
    refs: [
      { title: 'Thread (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Thread.html', supports: 'sleep 不释放监视器；join 等待线程终止；yield 只是给调度器的提示' },
      { title: 'Object (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html', supports: 'wait 释放对象监视器并进入 wait set；官方要求用 while 循环防止虚假唤醒；notify/notifyAll 语义' }
    ]
  },
  {
    id: 'wait-notify-on-object',
    title: '为什么 wait()、notify()、notifyAll() 定义在 Object 类，而不是 Thread 类？',
    category: '并发',
    date: '2026-12-01',
    time: '22:43',
    read: 4,
    hot: false,
    tags: ['Object', '监视器锁', '线程通信'],
    summary: '因为这三个方法操作的是「对象的监视器锁」，而锁属于对象、不属于线程。wait 的作用是让线程释放指定对象的锁并进入该对象的等待集，所以天然应该由 Object 提供。',
    sections: [
      { h: '30 秒速答', html: '<p>一句话：<strong>锁是对象的，不是线程的</strong>。这三个方法都是围绕「某个对象的监视器」工作的——等待它的 wait set、释放它的锁、唤醒在它上面等待的线程。它们的操作主体是对象，所以定义在 <code>Object</code> 上；如果放在 <code>Thread</code> 上，就无法表达「在哪个对象上等待 / 唤醒」。</p>' },
      { h: '为什么', html: '<p>从官方 Javadoc 看，<code>wait</code> 的语义是「当前线程把自己放进<strong>这个对象</strong>的 wait set，并放弃<strong>这个对象</strong>的所有同步声明」；<code>notify</code> 是「唤醒在<strong>这个对象</strong>监视器上等待的一个线程」。两者都强绑定到一个具体对象实例。</p><p>获得对象监视器的三种方式也印证了这一点：执行该对象的 synchronized 实例方法、执行以该对象加锁的 synchronized 块、执行该类的 synchronized 静态方法（Class 对象）。同一个时刻只有一个线程能拥有某个对象的监视器。</p>' },
      { h: '场景与取舍', html: '<p>如果真把 wait/notify 放在 Thread 上，线程间通信就必须额外传一个「锁对象」参数，语义反而绕。Java 选择把它们放在 Object 上，让「加锁对象」和「等待/唤醒对象」天然是同一个，代码里 <code>synchronized(lock) { lock.wait(); }</code> 一眼就能看出在等哪把锁。</p>' },
      { h: '高频追问', html: '<ul><li><strong>wait 和 notify 成对出现吗？</strong> notify 只唤醒一个且选择是任意的，通常优先 notifyAll，避免唤醒错线程导致死锁。</li><li><strong>不在同步块里调用 wait 会怎样？</strong> 抛 <code>IllegalMonitorStateException</code>。</li><li><strong>wait 会释放哪把锁？</strong> 只释放调用它的那个对象的锁；该线程持有的其他对象的锁仍保持。</li></ul>' },
      { h: '易错点', html: '<ul><li>答成「历史原因 / 随便设计的」——没抓到「锁属于对象」这个本质。</li><li>忽略「wait 只释放当前对象锁，不释放其他锁」这个细节。</li></ul>' }
    ],
    sourceHints: [
      { title: 'java高频面试题（2025最新） - 魔乐社区', url: 'https://modelers.csdn.net/69a50a637bbde9200b9ac9f2.html', note: '公开题集，含「为什么 wait/notify 定义在 Object 类」原题' }
    ],
    refs: [
      { title: 'Object (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html', supports: 'wait 把当前线程放入该对象的 wait set 并释放该对象的同步声明；notify 唤醒该对象监视器上等待的线程；获得监视器的三种方式' }
    ]
  },
  {
    id: 'daemon-vs-user-thread',
    title: '守护线程和用户线程有什么区别？',
    category: '并发',
    date: '2026-12-01',
    time: '22:44',
    read: 3,
    hot: false,
    tags: ['守护线程', 'JVM 退出'],
    summary: '唯一本质区别是「JVM 是否等它结束」：只剩守护线程时 JVM 直接退出，不等它们跑完。守护线程是服务线程（如 GC），不能承担必须完成的业务逻辑。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>用户线程</strong>是干活的线程，JVM 会等所有用户线程结束才退出；<strong>守护线程</strong>（daemon）是给用户线程提供服务的，官方定义是「当 JVM 中只剩守护线程时，JVM 就会退出」。</p><p>典型守护线程是 GC 线程。用 <code>Thread.setDaemon(true)</code> 设置，且必须在 <code>start()</code> 之前调用。</p>' },
      { h: '为什么', html: '<p>守护线程的存在意义是「伴随式服务」：它随用户线程启动而工作，用户线程都结束了，服务对象也没了，继续留着没有意义。所以 JVM 不把它当作退出的阻塞条件。</p><p>由此推出一条工程铁律：<strong>别把必须执行完的逻辑放在守护线程里</strong>。比如写文件、刷缓存、发消息这类操作，主线程一退出，守护线程可能被直接掐断，数据就丢了。</p>' },
      { h: '场景与取舍', html: '<ul><li>适合做守护：心跳、监控、缓存清理、后台轮询这类「有它更好、没它也能退」的辅助任务。</li><li>不适合做守护：订单落库、消息投递、数据写入等必须完成的核心业务。</li><li>线程池里如果要用守护线程，需自定义 <code>ThreadFactory</code> 设置 daemon 属性。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>GC 线程是守护线程吗？</strong> 是，这是最常见的例子。</li><li><strong>守护线程能访问用户线程资源吗？</strong> 能，但要注意用户线程退出后资源可能已被销毁。</li><li><strong>子线程会继承父线程的 daemon 属性吗？</strong> 会，新线程默认继承创建它的线程（守护属性），线程池里要显式留意。</li></ul>' },
      { h: '易错点', html: '<ul><li>以为守护线程「优先级低」——它和优先级是两回事，区别只在 JVM 退出行为。</li><li>把核心业务逻辑交给守护线程，导致进程退出时任务被中断。</li><li>在 <code>start()</code> 之后才调用 <code>setDaemon(true)</code>，会抛异常。</li></ul>' }
    ],
    sourceHints: [
      { title: 'java高频面试题（2025最新） - 魔乐社区', url: 'https://modelers.csdn.net/69a50a637bbde9200b9ac9f2.html', note: '公开题集，含守护线程与用户线程区别原题' },
      { title: 'Java线程小记 - CSDN DevPress', url: 'https://devpress.csdn.net/awstech/6a465ff3662f9a54cb884458.html', note: '公开题集，含守护线程定义与典型案例' }
    ],
    refs: [
      { title: 'Thread (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Thread.html', supports: '官方原文：The Java Virtual Machine exits when the only threads running are all daemon threads' }
    ]
  },
  {
    id: 'volatile-atomic-visibility',
    title: 'volatile 的作用是什么？能保证原子性吗？底层原理是什么？',
    category: '并发',
    date: '2026-12-01',
    time: '22:45',
    read: 5,
    hot: true,
    tags: ['volatile', '可见性', '有序性', 'JMM'],
    summary: 'volatile 保证可见性和有序性，不保证复合操作的原子性。写 volatile 会立即对其他线程可见，并禁止特定指令重排序；但 i++ 这种读-改-写三步操作仍然会丢更新，要用原子类或锁。',
    sections: [
      { h: '30 秒速答', html: '<p>两保证一不保证：</p><ul><li><strong>保证可见性</strong>：一个线程改了 volatile 变量，其他线程能立刻看到最新值。</li><li><strong>保证有序性</strong>：禁止特定指令重排序。</li><li><strong>不保证原子性</strong>：<code>count++</code> 是读-改-写三步，volatile 锁不住这个过程，多线程下仍会丢更新。</li></ul><p>底层靠内存屏障：写 volatile 时插入写屏障把工作内存值刷回主内存，读时插入读屏障让工作内存失效、从主内存重读；同时在字节码层面体现为禁止重排序。适用场景是「一个线程写、多个线程读」的状态标记，如停止开关、DCL 单例。</p>' },
      { h: '为什么', html: '<p>JLS 的 happens-before 规则里有明确一条：<strong>对一个 volatile 变量的写，happens-before 后续对这个变量的读</strong>。这意味着写线程在写 volatile 之前的所有操作结果，对读到这个新值的读线程都可见——这就是「可见性」的规范依据，不是玄学。</p><p>至于原子性，JLS 只承诺「单次 volatile 读/写」有原子性和可见性保证，不承诺「读-改-写」复合操作。所以 <code>volatile int count; count++;</code> 依然会丢数据，要用 <code>AtomicInteger</code> 或加锁。</p>' },
      { h: '场景与取舍', html: '<ul><li>状态标记、开关量（一个线程写、多个线程读）→ volatile 最轻量。</li><li>DCL 单例的 instance 字段 → 必须 volatile，防止拿到半初始化对象。</li><li>计数器、累加、库存扣减这类复合操作 → 用原子类或锁，别指望 volatile。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>volatile 能保证原子性吗？</strong> 不能。单次读写有原子性，但 i++ 这类复合操作没有。</li><li><strong>volatile 和 synchronized 的区别？</strong> volatile 是轻量同步机制，不阻塞、性能高，只管可见性和有序性；synchronized 是互斥锁，能保证原子性，但会阻塞。</li><li><strong>volatile 能替代锁吗？</strong> 只在「单写多读、无复合操作」的简单场景可以。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「volatile 保证线程安全」——这是错的，它不保证原子性。</li><li>把可见性理解成「其他线程立刻感知」，规范表述是 happens-before 的可见性保证，不要纠结物理时间。</li><li>以为 volatile 会让 i++ 变安全。</li></ul>' }
    ],
    sourceHints: [
      { title: 'JUC 实际业务高频面试题浅谈 - CSDN DevPress', url: 'https://devpress.csdn.net/v1/article/detail/161118802', note: '公开题集，含「volatile 关键字作用？能保证原子性吗？底层原理？」原题' },
      { title: '架构面试题汇总：并发和锁（三） - 腾讯云', url: 'https://cloud.tencent.com/developer/article/2398578', note: '公开题集，含 volatile 内存语义与可见性保证原题' }
    ],
    refs: [
      { title: 'Java Language Specification 8.3.1.4 volatile Fields - Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-8.html#jls-8.3.1.4', supports: 'volatile 字段在可见性和顺序上提供比普通字段更强的保证' },
      { title: 'Java Language Specification 17.4.5 Happens-before Order - Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-17.html#jls-17.4.5', supports: '官方原文：A write to a volatile field happens-before every subsequent read of that field' },
      { title: 'AtomicInteger (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/atomic/AtomicInteger.html', supports: '原子自增的正确做法，value 字段由 volatile 修饰且用 CAS 更新' }
    ]
  },
  {
    id: 'dcl-volatile-reordering',
    title: '什么是指令重排序？DCL 单例为什么必须加 volatile？',
    category: '并发',
    date: '2026-12-01',
    time: '22:46',
    read: 5,
    hot: true,
    tags: ['指令重排序', 'DCL', '单例', 'volatile'],
    summary: 'DCL 不加 volatile 时，new 对象的三步（分配内存→初始化→赋值引用）可能被重排序成「分配→赋值→初始化」，另一个线程拿到引用时对象还没初始化完，导致空指针或读到默认值。volatile 禁止这一步重排序。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>指令重排序</strong>是编译器和 CPU 在不改变单线程执行结果的前提下，调整指令执行顺序以优化性能；单线程无感，多线程可能出错。</p><p><strong>DCL 必须加 volatile 的原因</strong>：<code>instance = new Singleton()</code> 看似一步，实际是三步：① 分配内存 ② 初始化对象 ③ 把引用赋值给 instance。重排序后可能变成 ①③②。线程 A 执行到③时线程 B 进来，外层判空发现 instance 非 null 就直接返回，拿到的是<strong>还没初始化完的半对象</strong>，访问字段可能报错或读到默认值。给 instance 加 volatile 会禁止这一步重排序，同时保证初始化结果对其他线程可见。</p>' },
      { h: '为什么', html: '<p>关键在于 happens-before：volatile 写 happens-before 后续对同一变量的读。加了 volatile 后，构造器的初始化动作（在 volatile 写之前）对读到新引用的线程（在 volatile 读之后）可见，且不会被重排到赋值之后。</p><p>不加 volatile 时，JMM 允许其它线程「提前」看到对 instance 的写入，这是重排序 + 可见性两个问题叠加的结果。</p>' },
      { h: '场景与取舍', html: '<ul><li>懒加载单例且要兼顾性能 → DCL + volatile，这是正确写法。</li><li>更简单的方案：静态内部类持有单例，或枚举单例，天然由 JVM 保证初始化安全，不需要手写 DCL。</li><li>不追求懒加载 → 直接用饿汉式，最简单。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>为什么 double check（两次判空）？</strong> 第一次避免每次都加锁；第二次防止多个线程同时通过第一次检查后重复创建。</li><li><strong>volatile 在这里解决的是可见性还是有序性？</strong> 两者都有，重点是禁止「赋值引用」与「初始化对象」之间的重排序。</li><li><strong>不用 volatile 会一定出错吗？</strong> 不一定每次都出错，但在 JMM 下这是未被保证的行为，属于隐患，必须避免。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「DCL 有问题所以不能用」——正解是加 volatile 就没问题。</li><li>漏掉 volatile，只写双重判空 + synchronized。</li><li>把重排序解释成「JVM 随机打乱代码」，应强调是在不改变单线程结果前提下的优化。</li></ul>' }
    ],
    sourceHints: [
      { title: 'JUC 实际业务高频面试题浅谈 - CSDN DevPress', url: 'https://devpress.csdn.net/v1/article/detail/161118802', note: '公开题集，含「什么是指令重排序？DCL 单例为什么必须加 volatile？」原题' },
      { title: 'Java并发面试常见考点 - 华为云', url: 'https://bbs.huaweicloud.cn/blogs/375381', note: '公开题集，含 DCL 与 volatile 关系追问' }
    ],
    refs: [
      { title: 'Java Language Specification 17.4.5 Happens-before Order - Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-17.html#jls-17.4.5', supports: 'volatile 写 happens-before 后续读；为 DCL 的正确性提供规范依据' },
      { title: 'Java Language Specification 17.4.1 Shared Variables - Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-17.html#jls-17.4.1', supports: '多线程在共享主存上执行，规范定义了读共享内存可能看到哪些值，是重排序问题的来源' }
    ]
  },
  {
    id: 'synchronized-vs-reentrantlock',
    title: 'synchronized 和 ReentrantLock 有什么区别？怎么选型？',
    category: '并发',
    date: '2026-12-01',
    time: '22:47',
    read: 5,
    hot: true,
    tags: ['synchronized', 'ReentrantLock', '锁'],
    summary: 'synchronized 是 JVM 内置监视器锁，自动加解锁、不可中断、非公平；ReentrantLock 是 JDK 层的显式锁，基于 AQS，支持可中断、超时 tryLock、公平锁、多个 Condition，但必须手动在 finally 释放。',
    sections: [
      { h: '30 秒速答', html: '<p>核心差异记四条：</p><ul><li><strong>实现层级</strong>：synchronized 是 JVM 关键字（内置监视器锁），ReentrantLock 是 JDK 提供的类，基于 AQS。</li><li><strong>加解锁方式</strong>：synchronized 自动释放（离开同步块或方法异常也会释放）；ReentrantLock 必须手动 <code>lock()</code> / <code>unlock()</code>，通常写在 <code>finally</code> 里。</li><li><strong>能力</strong>：ReentrantLock 支持 <code>tryLock(timeout)</code> 超时、<code>lockInterruptibly()</code> 可中断、公平锁构造参数、多个 <code>Condition</code> 精确唤醒；synchronized 都不支持。</li><li><strong>公平性</strong>：两者默认都是非公平，但 ReentrantLock 可以传 <code>true</code> 设成公平锁（代价是性能下降）。</li></ul><p><strong>选型</strong>：简单互斥、临界区小、逻辑清晰 → 优先 synchronized；需要超时防死锁、可中断、公平性、多条件队列 → ReentrantLock。</p>' },
      { h: '为什么', html: '<p>官方对 ReentrantLock 的定位就是「与 synchronized 具有相同基本行为和语义，但具备扩展能力的互斥锁」。它额外提供：被最后成功加锁的线程持有（可重入）、<code>tryLock</code> 仅在当前无其他线程持有时获取、<code>lockInterruptibly</code> 在等待时可响应中断、可选公平参数、以及 <code>newCondition()</code>。</p><p>代价是「手动」：忘了在 finally 里 unlock 就可能造成锁永久占用，这是 ReentrantLock 最常见的事故来源。</p>' },
      { h: '场景与取舍', html: '<ul><li>业务里 90% 的简单同步 → synchronized，代码短、心智负担低，JDK 6 之后性能已大幅优化。</li><li>要避免线程无限期阻塞等锁 → <code>tryLock(timeout)</code>。</li><li>要实现生产者-消费者多条件精确唤醒 → 多个 <code>Condition</code>。</li><li>对公平性敏感（较少）→ 公平 ReentrantLock，但要接受吞吐下降。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>两者都是可重入锁吗？</strong> 都是。ReentrantLock 由「最后成功加锁且尚未解锁的线程」持有，同一线程可再次加锁。</li><li><strong>synchronized 能响应中断吗？</strong> 等待锁的过程中不能；ReentrantLock 的 <code>lockInterruptibly()</code> 可以。</li><li><strong>为什么有了 synchronized 还要 ReentrantLock？</strong> 为了超时、可中断、公平性、多 Condition 这些精细控制能力。</li></ul>' },
      { h: '易错点', html: '<ul><li>说 synchronized 一定比 ReentrantLock 慢——现代 JDK 优化后，简单场景差距很小。</li><li>用 ReentrantLock 却忘记 finally 释放锁。</li><li>以为 synchronized 可以通过参数设成公平锁——它只能是非公平的。</li></ul>' }
    ],
    sourceHints: [
      { title: '架构面试题汇总：并发和锁（三） - 腾讯云', url: 'https://cloud.tencent.com/developer/article/2398578', note: '公开题集，含 synchronized 与 ReentrantLock 对比原题' },
      { title: '并发与异步任务核心问答 - GitHub agent_java_offer', url: 'https://github.com/huangjun-314222/agent_java_offer/blob/HEAD/docs/interview_prep/02_%E5%90%8E%E7%AB%AF/04_%E5%B9%B6%E5%8F%91%E4%B8%8E%E5%BC%82%E6%AD%A5%E4%BB%BB%E5%8A%A1/01_%E6%A0%B8%E5%BF%83%E9%97%AE%E7%AD%94.md', note: '公开题集，含 synchronized vs ReentrantLock 与生产选型' }
    ],
    refs: [
      { title: 'ReentrantLock (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/locks/ReentrantLock.html', supports: '官方定位：与 synchronized 语义相同但有扩展能力；可重入、tryLock、lockInterruptibly、公平参数、newCondition' },
      { title: 'Object (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html', supports: 'synchronized 依赖对象监视器，同一时刻只有一个线程能拥有 monitor' }
    ]
  },
  {
    id: 'aqs-principle',
    title: '谈谈你对 AQS 的理解？AQS 怎么实现可重入锁？',
    category: '并发',
    date: '2026-12-01',
    time: '22:48',
    read: 5,
    hot: true,
    tags: ['AQS', 'ReentrantLock', '同步器'],
    summary: 'AQS（AbstractQueuedSynchronizer）是 JUC 的同步框架：用一个 volatile int state 表示资源状态，配合 FIFO 等待队列；抢不到资源的线程入队挂起，释放时唤醒后继。ReentrantLock 用 state 记录重入次数实现可重入。',
    sections: [
      { h: '30 秒速答', html: '<p>三句话骨架：</p><ol><li><strong>是什么</strong>：AQS 是构建阻塞锁和同步器（信号量、事件等）的框架，底层是<strong>一个 volatile int state</strong> + <strong>一条 FIFO 等待队列</strong>。</li><li><strong>怎么工作</strong>：线程先尝试 CAS 改 state 抢资源；成功就执行；失败就封装成节点加入队列并挂起；持有资源的线程释放时改 state 并唤醒队列中的后继节点。</li><li><strong>两种模式</strong>：独占模式（exclusive，如 ReentrantLock，同一时刻只有一个线程能成功）和共享模式（shared，如 Semaphore、CountDownLatch，多个线程可同时成功）。</li></ol><p><strong>可重入</strong>：ReentrantLock 把 state 当作「锁被持有的次数」。同一线程第一次加锁 state 从 0 变 1，重入时再 +1；每次 unlock 减 1，减到 0 才真正释放锁并唤醒后继。</p>' },
      { h: '为什么', html: '<p>JDK 官方把 AQS 定义为「依赖单个原子 int 值表示状态、并基于 FIFO 等待队列实现阻塞锁及相关同步器的框架」。把「状态表示」和「排队阻塞」这两件所有同步器都要做的事抽出来，上层只需定义「state 的语义」和「什么条件能获取/释放」，所以 ReentrantLock、CountDownLatch、Semaphore 都基于它实现。</p>' },
      { h: '场景与取舍', html: '<p>日常业务不该自己继承 AQS 写同步器——除非要实现 JDK 没有的同步语义。理解 AQS 的价值在于：看懂 ReentrantLock、CountDownLatch、Semaphore 的源码实现，面试能把「一个 state + 一条队列」讲清楚，就抓住了 JUC 的主干。</p>' },
      { h: '高频追问', html: '<ul><li><strong>AQS 的 state 是什么？</strong> 一个 volatile int，语义由子类定义：ReentrantLock 里是重入次数，Semaphore 里是许可数，CountDownLatch 里是计数。</li><li><strong>哪些同步器基于 AQS？</strong> ReentrantLock、Semaphore、CountDownLatch、ReentrantReadWriteLock 等。</li><li><strong>公平和非公平怎么实现的？</strong> 非公平锁直接 CAS 抢；公平锁先检查队列里是否有等待者，有就排队。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 AQS 说成「一个具体的锁」——它是框架/基类，不是锁本身。</li><li>只背「state + 队列」却说不出 state 在不同同步器里的含义。</li><li>混淆独占模式和共享模式。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java并发面试常见考点 - 华为云', url: 'https://bbs.huaweicloud.cn/blogs/375381', note: '公开题集，含「谈谈你对 AQS 的理解，AQS 如何实现可重入锁」原题' },
      { title: '2026大厂高并发高频面试题汇总 - 今日头条', url: 'https://m.toutiao.com/article/7685758963119407657', note: '公开面经汇总，含 AQS 底层原理与核心数据结构' }
    ],
    refs: [
      { title: 'AbstractQueuedSynchronizer (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/locks/AbstractQueuedSynchronizer.html', supports: '官方定义：基于 FIFO 等待队列与单个原子 int 状态的同步器框架，支持独占/共享两种模式' },
      { title: 'ReentrantLock (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/locks/ReentrantLock.html', supports: '可重入锁语义与可选公平参数，印证 AQS state 记录持有次数的实现思路' }
    ]
  },
  {
    id: 'jmm-happens-before',
    title: '什么是 Java 内存模型（JMM）？happens-before 规则有哪些？',
    category: '并发',
    date: '2026-12-01',
    time: '22:49',
    read: 6,
    hot: true,
    tags: ['JMM', 'happens-before', '内存模型'],
    summary: 'JMM 是规范，定义多线程在共享内存上的读写可见性规则，核心是 happens-before：A happens-before B，则 A 的结果对 B 可见且排在 B 之前。要背程序顺序、监视器锁、volatile、start、join、中断、finalizer、传递性这几条。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>JMM 是规范，不是实现</strong>：它定义了多线程程序读写共享内存时，一个读能看到哪个值的规则，解决可见性、有序性、原子性问题。</p><p><strong>happens-before</strong> 是这套规则的核心：如果 A happens-before B，那么 A 的结果对 B 可见，且 A 排在执行顺序上 B 之前。规范里的关键规则：</p><ol><li>程序顺序：同一线程中，前面的操作 hb 后面的操作。</li><li>监视器锁：对锁的解锁 hb 后续对同一锁的加锁。</li><li>volatile：对 volatile 字段的写 hb 后续的读。</li><li>线程启动：对线程 <code>start()</code> 的调用 hb 该线程中的任何操作。</li><li>线程终止：线程中所有操作 hb 其他线程成功从该线程 <code>join()</code> 返回。</li><li>中断：<code>interrupt()</code> 调用 hb 被中断线程检测到中断事件。</li><li>对象终结：构造器结束 hb 该对象 finalizer 开始。</li><li>传递性：A hb B 且 B hb C，则 A hb C。</li></ol>' },
      { h: '为什么', html: '<p>JLS 原文对 happens-before 的定义是：两个动作可被 happens-before 关系排序，若一个动作 happens-before 另一个，则<strong>第一个对第二个可见，且排在第二个之前</strong>。</p><p>要注意「happens-before」不等于「时间上先发生」——它表达的是可见性与顺序的保证。只要满足 happens-before，即使底层重排序了，也要注意结果必须表现为规范要求的那样。JLS 只定义 shared/heap memory，所谓的「工作内存 / 主内存」是帮助理解的抽象模型，不是物理硬件的准确描述。</p>' },
      { h: '场景与取舍', html: '<p>这题的价值是「证明代码正确性」：比如 volatile 标记位为什么能保证可见性、DCL 为什么必须 volatile、start() 之前写的变量为什么子线程能看到——都能用 happens-before 规则推导出来，而不是靠背结论。</p>' },
      { h: '高频追问', html: '<ul><li><strong>happens-before 是时间先后吗？</strong> 不是，它是可见性和顺序的保证关系。</li><li><strong>没有 happens-before 关系会怎样？</strong> JMM 不保证其可见性和执行顺序，可能出现读到旧值等未定义行为。</li><li><strong>JMM 和 JVM 的关系？</strong> JMM 是规范，JVM 实现只要保证规范的效果即可，具体可以用屏障、缓存一致性协议等手段。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 JMM 说成「物理内存结构」——它是抽象规范。</li><li>把「工作内存」当成真实的一级缓存去答，规范层面并不这么定义。</li><li>漏掉传递性规则，无法解释复合场景的可见性。</li></ul>' }
    ],
    sourceHints: [
      { title: '【Java并发编程】JMM Java内存模型 - 阿里云开发者社区', url: 'https://developer.aliyun.com/article/1736309', note: '公开题集，含 JMM 与 happens-before 规则原题' },
      { title: '什么是 Java 的 happens-before 规则？- 面试鸭', url: 'https://www.mianshiya.com/history/1832833835383963649/question/1780933295039606785', note: '公开题集，含 happens-before 八大规则' }
    ],
    refs: [
      { title: 'Java Language Specification 17.4.5 Happens-before Order - Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-17.html#jls-17.4.5', supports: 'happens-before 的权威定义与规则：程序顺序、解锁加锁、volatile、start、join、终结、传递性' },
      { title: 'Java Language Specification 17.4.4 Synchronization Order - Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-17.html#jls-17.4.4', supports: '中断规则：interrupt() 与检测中断之间的 synchronizes-with 关系' },
      { title: 'Java Language Specification 17.4.1 Shared Variables - Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-17.html#jls-17.4.1', supports: '规范只定义共享内存/堆内存，是理解 JMM 抽象性的依据' }
    ]
  },
  {
    id: 'cas-aba-problem',
    title: 'CAS 原理是什么？什么是 ABA 问题？怎么解决？',
    category: '并发',
    date: '2026-12-01',
    time: '22:50',
    read: 6,
    hot: true,
    tags: ['CAS', 'ABA', '原子类', '无锁'],
    summary: 'CAS 是「比较并交换」：拿预期值 A 和内存值 V 比较，相等就改成新值 B，否则重试，靠 CPU 指令保证原子性。ABA 是值从 A 改成 B 又改回 A，CAS 会误判「没变过」，用 AtomicStampedReference 加版本号解决。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>CAS</strong>（Compare And Swap）三个操作数：内存位置 V、预期原值 A、新值 B。当 V 的值等于 A 时，才把 V 改成 B，否则不修改并返回失败；典型用法是失败后自旋重试。它是乐观锁思路，靠硬件指令保证「比较 + 交换」这一步原子。</p><p><strong>ABA 问题</strong>：一个值从 A 被改成 B，又被改回 A，CAS 检查时发现还是 A，就认为没人改过并成功交换，但中间状态变化被掩盖了。在纯数值计数场景通常无害，在链表/栈这类涉及节点复用的无锁结构里可能造成节点丢失或重复插入。</p><p><strong>解决</strong>：用 <code>AtomicStampedReference</code>，把引用和 int 版本号绑在一起原子更新，CAS 时同时校验值和版本号；A→B→A 会变成 A1→B2→A3，版本号不同，CAS 失败。</p>' },
      { h: '为什么', html: '<p>CAS 的三大经典问题要一起答：</p><ul><li><strong>ABA</strong>：只比当前值、不记录修改历史，用版本号解决。</li><li><strong>自旋开销</strong>：竞争激烈时大量线程反复失败重试，CPU 空转；可以用退避、分段（如 LongAdder）或改回锁。</li><li><strong>只能保证一个变量的原子性</strong>：多变量要封装成对象用 <code>AtomicReference</code>，或者直接用锁。</li></ul><p>源码层面，JDK 8 的 <code>AtomicInteger</code> 用 <code>volatile int value</code> + <code>Unsafe.compareAndSwapInt</code> 实现 CAS；<code>incrementAndGet()</code> 走的是 <code>Unsafe.getAndAddInt</code>，<code>getAndUpdate()</code> 这类自定义函数式更新才是显式的「循环 + compareAndSet」自旋写法。</p>' },
      { h: '场景与取舍', html: '<ul><li>低竞争的单变量计数、状态翻转 → CAS/原子类，无锁、开销小。</li><li>高并发纯计数 → <code>LongAdder</code> 分段，比 AtomicLong 在高竞争下更优。</li><li>涉及指针/节点复用的无锁数据结构 → 必须防 ABA，用带版本号的原子引用。</li><li>临界区复杂、多变量、竞争高 → 老实用锁，别硬上 CAS。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>CAS 的底层靠什么保证原子？</strong> CPU 的 cmpxchg 类原子指令，由硬件保证读-比-写不可被打断。</li><li><strong>ABA 在哪些场景真的有害？</strong> 无锁栈/队列、对象地址复用；单纯整型自增通常无害。</li><li><strong>除了 AtomicStampedReference 还有什么方案？</strong> <code>AtomicMarkableReference</code> 用布尔标记位，适合只需标记「逻辑删除」的场景。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 ABA 说成「CAS 的 bug」——它是纯值比较语义的固有特性，不是实现错误。</li><li>说「CAS 完全无开销」——高竞争下自旋的 CPU 消耗可能超过锁。</li><li>说「AtomicInteger.incrementAndGet 是 for 循环 + compareAndSet」——JDK 8 源码实际走 Unsafe.getAndAddInt。</li></ul>' }
    ],
    sourceHints: [
      { title: '并发深巷里的 CAS 与 ABA - 天翼云', url: 'https://www.ctyun.cn/developer/article/736316096696389', note: '公开题集，含 CAS 原理与 ABA 问题高频陷阱' },
      { title: '【总结】CAS - 牛客博客', url: 'https://blog.nowcoder.net/n/49e9530906f54beabfb72e616ed50ee5', note: '公开面试精华，含 CAS 三大缺点与 ABA 解法' }
    ],
    refs: [
      { title: 'AtomicStampedReference (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/atomic/AtomicStampedReference.html', supports: '官方定义：把引用与 int stamp 绑定原子更新，compareAndSet 同时校验引用与版本号' },
      { title: 'AtomicInteger.java - OpenJDK 8u', url: 'https://raw.githubusercontent.com/openjdk/jdk8u/master/jdk/src/share/classes/java/util/concurrent/atomic/AtomicInteger.java', supports: 'value 为 volatile int；compareAndSet 调用 Unsafe.compareAndSwapInt；getAndUpdate 使用循环 + compareAndSet' }
    ]
  },
  {
    id: 'countdownlatch-cyclicbarrier-semaphore',
    title: 'CountDownLatch、CyclicBarrier、Semaphore 有什么区别？',
    category: '并发',
    date: '2026-12-01',
    time: '22:51',
    read: 5,
    hot: true,
    tags: ['JUC工具', '同步器', '限流'],
    summary: 'CountDownLatch 是「一个线程等 N 个任务完成」，一次性不可重置；CyclicBarrier 是「N 个线程互相等，到齐再一起走」，可循环复用且支持屏障回调；Semaphore 是「控制同时访问资源的线程数」，本质是许可计数。',
    sections: [
      { h: '30 秒速答', html: '<p>一张对比表直接背：</p><ul><li><strong>CountDownLatch</strong>：一个/多个线程等其它线程的一组操作完成。计数从 N 递减到 0，await 阻塞到 0；<strong>一次性，count 不能重置</strong>。</li><li><strong>CyclicBarrier</strong>：一组线程互相等待，全部到达屏障点才一起放行；<strong>可循环复用</strong>，支持可选的 barrierAction 回调（最后一个到达的线程执行）。</li><li><strong>Semaphore</strong>：维护一组许可，<code>acquire()</code> 拿许可、<code>release()</code> 还许可，用来控制并发访问数量，可设公平性。</li></ul><p>记忆锚点：<strong>门闩等别人、栅栏大家等、信号量控人数</strong>。</p>' },
      { h: '为什么', html: '<p>官方 CountDownLatch Javadoc 明确说它是「one-shot phenomenon — the count cannot be reset」，需要可重置的就用 CyclicBarrier。CyclicBarrier 的 Javadoc 则说它之所以叫 Cyclic，是因为「can be re-used after the waiting threads are released」，且屏障动作在最后一个线程到达后、放行之前执行。</p><p>Semaphore 的概念是「维护一组 permit」，<code>acquire()</code> 必要时阻塞直到拿到许可，<code>release()</code> 增加一个许可，可以选择公平参数。注意它并不真的创建许可对象，只是维护一个计数。</p>' },
      { h: '场景与取舍', html: '<ul><li>主线程等多个子任务全部完成再汇总 → CountDownLatch。</li><li>多阶段并行计算，每轮结束要合并结果再进入下一轮 → CyclicBarrier + barrierAction。</li><li>接口限流、连接池、控制同时访问下游的并发数 → Semaphore。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>CountDownLatch 能循环用吗？</strong> 不能，计数归零后 await 立即返回；要循环用 CyclicBarrier。</li><li><strong>CyclicBarrier 有线程中断会怎样？</strong> 官方的 all-or-none breakage 模型：一个线程提前离开，其他等待线程都会抛 <code>BrokenBarrierException</code>，屏障进入 broken 状态。</li><li><strong>三者底层？</strong> CountDownLatch 和 Semaphore 基于 AQS 共享模式；CyclicBarrier 内部用 ReentrantLock + Condition。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 CountDownLatch 和 CyclicBarrier 的等待方向搞反：前者是「一方等多方」，后者是「多方互等」。</li><li>以为 CyclicBarrier 的回调由固定线程执行——官方说最后一个到达的线程执行，且 await 返回到达序号可用于指定。</li><li>用 CountDownLatch 做需要多轮的场景。</li></ul>' }
    ],
    sourceHints: [
      { title: 'CountDownLatch / CyclicBarrier / Semaphore 面试高频问答清单 - 博客园', url: 'https://www.cnblogs.com/wochunyang/articles/21818106', note: '公开题集，含三者区别原题与面试速记模板' },
      { title: '京东二面：CountDownLatch、CyclicBarrier、Semaphore 区别', url: 'http://mp.weixin.qq.com/s?__biz=MzkwNjQ5NDA5Mg==&mid=2247484822&idx=1&sn=96beae07cd3a7d8ed2427f08a36296bb', note: '公开面经，明确京东二面真题' }
    ],
    refs: [
      { title: 'CountDownLatch (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/CountDownLatch.html', supports: 'one-shot 不可重置；await/countDown 语义；官方建议需要重置时用 CyclicBarrier' },
      { title: 'CyclicBarrier (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/CyclicBarrier.html', supports: '可复用；barrierAction 由最后到达线程执行；breakage 模型与 BrokenBarrierException' },
      { title: 'Semaphore (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/Semaphore.html', supports: 'permit 计数；acquire/release 语义；可选公平参数' }
    ]
  },
  {
    id: 'threadlocal-memory-leak',
    title: 'ThreadLocal 原理是什么？为什么会导致内存泄漏？',
    category: '并发',
    date: '2026-12-01',
    time: '22:52',
    read: 6,
    hot: true,
    tags: ['ThreadLocal', '内存泄漏', '弱引用'],
    summary: 'ThreadLocal 把变量放进当前线程自己的 ThreadLocalMap，实现线程隔离。内存泄漏的根因是 Entry 的 key 是弱引用、value 是强引用：key 被 GC 后变为 null，value 仍被「线程→map→entry→value」强引用链持有；线程池线程长期复用，value 无法回收。用完必须 remove()。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>原理</strong>：ThreadLocal 提供线程局部变量，每个线程通过 get/set 访问时拿到的是<strong>自己独立的一份副本</strong>。数据实际存在当前线程的 <code>ThreadLocalMap</code> 里，ThreadLocal 实例作为 key；典型用法是声明为 <code>private static</code> 字段。</p><p><strong>内存泄漏</strong>：ThreadLocalMap 的 Entry 中 <strong>key 是弱引用、value 是强引用</strong>。当外部对 ThreadLocal 的强引用消失，GC 会回收 key，Entry 变成 key=null 的「脏条目」；但 value 还被 <code>Thread → threadLocals → Entry → value</code> 这条强引用链挂着。普通线程结束就销毁，影响小；<strong>线程池线程长期存活</strong>，value 一直占内存，越积越多最终 OOM。</p><p><strong>正确做法</strong>：用完在 <code>finally</code> 里调用 <code>remove()</code>。</p>' },
      { h: '为什么', html: '<p>很多人误以为「弱引用是泄漏元凶」，其实反过来：弱引用是 JDK 的防护设计——即使外部忘了释放 ThreadLocal，key 也能被回收。真正的问题是 value 是强引用，且线程池的线程不结束。</p><p>OpenJDK 源码注释写得很直白：ThreadLocalMap 用弱引用作 key，是为了「处理体量大且长生命周期的使用」；但没有引用队列，stale entry <strong>只在表开始空间不足时才保证被清除</strong>。也就是说不能指望 JVM 自动清理，必须手动 remove。</p><p>为什么 value 不也设成弱引用？因为那样 <code>set()</code> 进去的对象只要没别处强引用，下次 GC 就没了，<code>get()</code> 拿到 null，数据直接丢失。</p>' },
      { h: '场景与取舍', html: '<p>典型场景是 Web 请求里透传用户上下文、TraceId、事务上下文：拦截器 <code>set()</code>，在 finally / 请求结束回调里 <code>remove()</code>。除了泄漏，不清理还会造成<strong>线程池线程复用导致的数据串位</strong>——上一个请求的用户信息被下一个请求读到，这比 OOM 更隐蔽也更危险。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么 key 是弱引用？</strong> 让 ThreadLocal 对象在外部无引用时能被回收，降低泄漏风险。</li><li><strong>为什么 value 不能是弱引用？</strong> 否则值随时可能被 GC 掉，get 拿到 null。</li><li><strong>ThreadLocalMap 怎么解决哈希冲突？</strong> 开放寻址法（线性探测），不是 HashMap 的拉链法。</li><li><strong>InheritableThreadLocal 是什么？</strong> 子线程可以继承父线程中的值，但线程池场景下要注意继承时机与清理。</li></ul>' },
      { h: '易错点', html: '<ul><li>把责任全推给「弱引用」——根因是 value 强引用 + 线程长期存活 + 未 remove。</li><li>以为 ThreadLocal 存在 ThreadLocal 对象里——实际存在各线程自己的 ThreadLocalMap 中。</li><li>只 set 不 remove，尤其在线程池里。</li></ul>' }
    ],
    sourceHints: [
      { title: '面试官：ThreadLocal 导致内存泄漏的原因？- 腾讯云', url: 'https://cloud.tencent.com/developer/article/2685524', note: '公开面试题，含「ThreadLocal 为什么会导致内存泄漏」原题' },
      { title: 'Java并发常见面试题总结（下） - JavaGuide', url: 'https://javaguide.cn/java/concurrent/java-concurrent-questions-03.html', note: '公开题集，含 ThreadLocal 原理与内存泄漏分析' }
    ],
    refs: [
      { title: 'ThreadLocal (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/ThreadLocal.html', supports: '每个线程有独立副本；ThreadLocal 通常是 private static 字段；remove() 移除当前线程的值' },
      { title: 'ThreadLocal.java - OpenJDK 8u', url: 'https://raw.githubusercontent.com/openjdk/jdk8u/master/jdk/src/share/classes/java/lang/ThreadLocal.java', supports: 'Entry extends WeakReference 且 value 为强引用；源码注释说明未提供引用队列，stale entry 只在表扩容时保证清除' }
    ]
  },
  {
    id: 'deadlock-conditions',
    title: '死锁产生的四个必要条件是什么？如何避免和排查？',
    category: '并发',
    date: '2026-12-01',
    time: '22:53',
    read: 5,
    hot: true,
    tags: ['死锁', '排查', 'jstack'],
    summary: '死锁四条件：互斥、持有并等待、不可剥夺、循环等待，缺一不可；破坏任意一个即可避免。排查用 jstack 看「Found one Java-level deadlock」，或用 ThreadMXBean.findDeadlockedThreads() 编程检测。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>死锁</strong>是两个或以上线程永久阻塞、互相等待对方释放资源的状态。</p><p><strong>四个必要条件（缺一不可）</strong>：</p><ol><li>互斥条件：资源同一时刻只能被一个线程占用。</li><li>持有并等待：线程已持有资源，还要申请新资源，且不释放已持有的。</li><li>不可剥夺：线程已获得的资源不能被强行抢走，只能自己释放。</li><li>循环等待：多个线程形成首尾相接的等待环。</li></ol><p><strong>避免</strong>：破坏其中任一条件。工程上最常用的是<strong>统一加锁顺序</strong>（破坏循环等待）、一次性申请所有资源（破坏持有并等待）、用 <code>tryLock(timeout)</code> 超时放弃（破坏不可剥夺）、缩短锁持有时间、不在锁内做耗时操作。</p><p><strong>排查</strong>：<code>jstack &lt;pid&gt;</code> 找输出里的 <code>Found one Java-level deadlock</code>，看 BLOCKED 线程和锁持有关系；也可用 JConsole/VisualVM，或代码里调 <code>ThreadMXBean.findDeadlockedThreads()</code>。</p>' },
      { h: '为什么', html: '<p>官方 Java 教程用两个朋友互相鞠躬的例子解释死锁：每人都要等对方回礼才起身，两人同时鞠躬就永远卡住——双方各自持有一个资源、同时等待对方释放，正是循环等待。</p><p>四个条件是「必要条件」，意味着只要有一个不成立就形不成死锁。互斥通常无法破坏（加锁就是为了互斥），所以实践中盯住另外三个：一次性申请、可超时放弃、按固定顺序加锁。</p>' },
      { h: '场景与取舍', html: '<ul><li>多个资源必须同时锁定 → 全局约定加锁顺序，或按资源 id 排序后加锁。</li><li>担心等锁无限阻塞 → <code>tryLock(timeout)</code>，拿不到就回滚释放已持有的锁。</li><li>线上已经死锁 → 先 jstack 定位，临时重启恢复，再改代码消除成因。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>死锁、活锁、饥饿区别？</strong> 死锁是互相阻塞不动；活锁是都在跑但互相谦让没进展；饥饿是长期抢不到资源。</li><li><strong>死锁一定发生在 synchronized 之间吗？</strong> 不是，ReentrantLock、数据库锁、分布式锁混用且顺序不一致都可能死锁。</li><li><strong>findDeadlockedThreads 和 findMonitorDeadlockedThreads 区别？</strong> 前者检测对象监视器和可拥有同步器两类死锁，后者只检测对象监视器。</li></ul>' },
      { h: '易错点', html: '<ul><li>只背四个条件，说不出工程上「怎么破坏」的具体手段。</li><li>以为死锁只发生在两个线程之间——多个线程形成环也可以。</li><li>排查时只看 CPU 占用；死锁线程通常是 BLOCKED、CPU 不高，要看线程栈里的锁等待关系。</li></ul>' }
    ],
    sourceHints: [
      { title: '什么是死锁？如何避免和排查死锁？- 卡码笔记', url: 'https://notes.kamacoder.com/java/deadlock_avoid_troubleshoot.html', note: '公开题集，含四条件、避免方法与 jstack 排查' },
      { title: '美团面试：如何检测和避免线程死锁？- JavaGuide', url: 'http://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247543022&idx=1&sn=22d7f9be4f68ffd1fee87accde6259be', note: '公开面经，明确美团面试真题' }
    ],
    refs: [
      { title: 'Deadlock (The Java Tutorials) - Oracle', url: 'https://docs.oracle.com/javase/tutorial/essential/concurrency/deadlock.html', supports: '官方对死锁的定义：两个或多个线程互相永久阻塞等待' },
      { title: 'ThreadMXBean (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/management/ThreadMXBean.html', supports: 'findDeadlockedThreads 检测监视器与可拥有同步器构成的死锁环；findMonitorDeadlockedThreads 只检测监视器死锁' }
    ]
  },
  {
    id: 'jvm-runtime-data-areas',
    title: 'JVM 运行时数据区怎么划分？哪些线程私有、哪些共享？',
    category: 'JVM',
    date: '2026-12-01',
    time: '23:10',
    read: 7,
    hot: true,
    tags: ['JVM', '运行时数据区', 'OOM'],
    summary: '六块区域：程序计数器、Java 虚拟机栈、本地方法栈、堆、方法区、运行时常量池；前三块跟线程走，后三块线程共享。「程序计数器唯一不会 OOM」不是规范原句，而是规范只在它这一节没列异常条件。',
    sections: [
      { h: '30 秒速答', html: '<p>按生命周期分两组就能背：</p><ul><li><strong>线程私有</strong>：程序计数器、Java 虚拟机栈、本地方法栈——随线程创建，随线程销毁。</li><li><strong>线程共享</strong>：堆、方法区、运行时常量池——随虚拟机启动创建，退出才销毁。</li></ul><p>JVMS 原文：<code>Some of these data areas are created on Java Virtual Machine start-up and are destroyed only when the Java Virtual Machine exits. Other data areas are per thread.</code></p>' },
      { h: '六块区域各存什么', html: '<ul><li><strong>程序计数器</strong>：每个 JVM 线程都有自己的 <code>pc</code> 寄存器，保存当前执行的字节码地址；执行 native 方法时值为 undefined。</li><li><strong>Java 虚拟机栈</strong>：每线程一个私有栈，<code>A Java Virtual Machine stack stores frames</code>。栈帧里有局部变量表、操作数栈、动态链接、返回地址。栈深度超限抛 <code>StackOverflowError</code>；可扩展但申请不到内存抛 <code>OutOfMemoryError</code>。</li><li><strong>本地方法栈</strong>：为 native 方法服务；规范允许实现不提供，提供时通常也是每线程一个。</li><li><strong>堆</strong>：<code>shared among all Java Virtual Machine threads</code>，类实例和数组的内存从这里分配，是 GC 的主战场。</li><li><strong>方法区</strong>：同样线程共享，存类信息、常量、静态变量、编译后的代码等。</li><li><strong>运行时常量池</strong>：每个类/接口一份，<code>Each run-time constant pool is allocated from the Java Virtual Machine\'s method area</code>。</li></ul>' },
      { h: '两个容易背错的点', html: '<p><strong>1. 「程序计数器唯一不会 OOM」要换个说法。</strong> JVMS 2.5 并没有这句原文；准确说法是：其他区域小节都明确列出了 <code>StackOverflowError</code> 或 <code>OutOfMemoryError</code>，而 pc 寄存器小节没有列任何异常条件。面试时这么说，比背一句来路不明的结论稳。</p><p><strong>2. 方法区 ≠ 永久代。</strong> 方法区是规范里的逻辑区域，永久代/元空间是具体实现对它的落地。Oracle 排障文档明确说 JDK 8 的类元数据分配在 native memory（metaspace），耗尽时抛 <code>OutOfMemoryError: Metaspace</code>；把它和堆混为一谈会直接答错 OOM 定位方向。</p>' },
      { h: '场景与取舍', html: '<p>这道题真正的用途是<strong>给 OOM 定位分区</strong>：报 <code>Java heap space</code> 去查堆；报 <code>Metaspace</code> 去查类元数据/类加载器；出现 <code>StackOverflowError</code> 去查递归和栈深度。区域判断错了，后面所有工具都白用。</p>' },
      { h: '高频追问', html: '<p><strong>Q：虚拟机栈会被 GC 吗？</strong> A：栈帧随方法调用/返回自动入栈出栈，不由 GC 回收；但栈帧里的局部变量可以引用堆对象，那部分对象仍受 GC 管理。</p><p><strong>Q：运行时常量池在堆里吗？</strong> A：按 JVMS，它从方法区分配；不要因为它装着字符串常量就答「在堆里」。</p>' },
      { h: '易错点', html: '<ul><li>把「本地方法栈」和「Java 虚拟机栈」说成同一个东西：前者服务 native 方法，后者服务 Java 方法。</li><li>说 pc 寄存器存的是字节码本身——存的是当前执行位置。</li><li>把「方法区」直接等同于某个 JDK 版本的永久代/元空间实现。</li></ul>' }
    ],
    sourceHints: [
      { title: '【面试特集】JVM 内存与对象', url: 'https://gitcode.csdn.net/6a0533660a2f6a37c5a9f54f.html', note: '公开题集，Q1 即「JVM 内存模型（运行时数据区）？」' },
      { title: '【面试】JVM - CSDN DevPress', url: 'https://devpress.csdn.net/v1/article/detail/161197076', note: '公开面试题整理，含运行时数据区详解' },
      { title: 'JVM 核心基础｜运行时数据区、类加载过程、双亲委派模型', url: 'https://openeuler.csdn.net/6add612f536f457592b204be.html', note: '公开高频题汇总，含「程序计数器会不会 OOM」' }
    ],
    refs: [
      { title: 'Java Virtual Machine Specification SE 8, 2.5 Runtime Data Areas', url: 'https://docs.oracle.com/javase/specs/jvms/se8/html/jvms-2.html#jvms-2.5', supports: '六块区域的权威定义、线程共享/私有归属、各区域列出的 Error 条件' },
      { title: 'Understand the OutOfMemoryError Exception - Oracle Java SE 8 Troubleshooting Guide', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/troubleshoot/memleaks002.html', supports: 'JDK 8 类元数据分配在 native memory（metaspace），耗尽抛 OutOfMemoryError: Metaspace' }
    ]
  },
  {
    id: 'jvm-object-creation-layout',
    title: '一个对象是怎么创建出来的？对象在内存里长什么样？',
    category: 'JVM',
    date: '2026-12-01',
    time: '23:12',
    read: 8,
    hot: true,
    tags: ['JVM', '对象创建', '对象头'],
    summary: '五步：类加载检查 → 分配内存（指针碰撞/空闲列表，TLAB 走线程私有快路径）→ 零值初始化 → 设置对象头 → 执行构造方法。对象头 + 实例数据 + 对齐填充是 HotSpot 的布局，不是 JVM 规范强制的结构。',
    sections: [
      { h: '30 秒速答', html: '<p>遇到 <code>new</code>，HotSpot 大致走五步：<strong>①类加载检查 → ②分配内存 → ③零值初始化 → ④设置对象头 → ⑤执行构造方法 <code>&lt;init&gt;</code></strong>。内存布局是<strong>对象头 + 实例数据 + 对齐填充</strong>。注意最后一句是 HotSpot 的实现，JVM 规范并不规定对象内部长什么样。</p>' },
      { h: '为什么是这个顺序', html: '<p><strong>类加载检查</strong>：<code>new</code> 指令要先确认类已被加载、解析、初始化，否则先走类加载流程。</p><p><strong>分配内存</strong>：两种策略由堆是否规整决定——堆规整用<strong>指针碰撞</strong>（移动分界指针），不规整用<strong>空闲列表</strong>（找一块足够大的连续空间）。多线程同时分配会冲突，HotSpot 的主要手段是 <strong>TLAB</strong>：OpenJDK 源码里明确有 <code>allocate_from_tlab</code> 与 <code>allocate_from_tlab_slow</code>，并注明 <code>All TLAB allocations must go through this</code>——大部分分配走线程私有缓冲区，慢路径才需要额外处理。对象大小在类加载完成后就能确定。</p><p><strong>零值初始化 → 设置对象头 → 执行构造方法</strong>：先把实例字段置为 0/false/null，保证字段不赋值也能读；再填对象头；最后才执行 <code>&lt;init&gt;</code> 把字段改成你写的值。所以<strong>零值初始化一定发生在构造函数之前</strong>。</p>' },
      { h: '对象在内存里长什么样', html: '<p>JVMS 的原话是：<code>The Java Virtual Machine does not mandate any particular internal structure for objects.</code> 所以「三段式布局」是 HotSpot 的实现事实，不是规范。</p><p>在 HotSpot 里，对象头至少有两个字段（OpenJDK 8u <code>oop.hpp</code> 里的 <code>oopDesc</code>）：</p><ul><li><code>volatile markOop _mark</code>：标记字段，存放哈希码、GC 分代年龄、锁状态等运行时数据。</li><li><code>union _metadata { Klass* _klass; narrowKlass _compressed_klass; }</code>：类型指针， JVM 靠它知道这个对象属于哪个类。</li></ul><p>后面是<strong>实例数据</strong>（父类和本类的字段）与<strong>对齐填充</strong>（占位、保证对齐）。</p>' },
      { h: '场景与取舍', html: '<p>规范层面，JVMS 明确所有类实例和数组的内存都从堆分配；实现层面，JIT 可以基于逃逸分析做标量替换，把可替换对象的分配从生成的代码里消除。这里有个官方明确的纠偏点：Oracle 文档写道 <code>It does not replace a heap allocation with a stack allocation for non-globally escaping objects</code>——<strong>做标量替换/消除分配，不等于把对象搬到栈上</strong>。答题顺序是：<strong>先说规范语义，再补实现优化</strong>，不要一上来就说「对象不一定在堆上」而把规范答没了。</p>' },
      { h: '高频追问', html: '<p><strong>Q：为什么要有对齐填充？</strong> A：HotSpot 要求对象大小按平台字长对齐，实例数据部分不整齐时补占位，访问更高效。</p><p><strong>Q：对象头里的 mark word 存什么？</strong> A：哈希码、GC 分代年龄、锁状态标志等运行时元数据；从源码的 <code>_mark</code> 字段能直接对应上。</p>' },
      { h: '易错点', html: '<ul><li>把「零值初始化」和「构造函数赋值」说成一回事——前者在前，后者在后。</li><li>把 HotSpot 的「对象头 + 实例数据 + 对齐填充」说成 JVM 规范规定。</li><li>只背「指针碰撞/空闲列表」，答不出 TLAB 解决的是多线程分配冲突。</li></ul>' }
    ],
    sourceHints: [
      { title: '高频八股：new 一个对象在堆中的历程', url: 'https://cloud.tencent.com/developer/article/1945814', note: '公开题集，含面试官问答式原题与背诵版' },
      { title: '面试题：JVM 在 Java 堆中对对象的创建、内存结构、访问方式', url: 'https://time.geekbang.org/column/article/400775', note: '公开面试专栏，明确以「面试题」命名' },
      { title: '深入理解 Java 内存区域（最新版面试题）', url: 'https://developer.cloud.tencent.com/article/2302648', note: '公开面试题整理，含对象创建过程与内存布局' }
    ],
    refs: [
      { title: 'Java Virtual Machine Specification SE 8, 2.5 / 2.7', url: 'https://docs.oracle.com/javase/specs/jvms/se8/html/jvms-2.html', supports: '类实例与数组从堆分配；JVM 不规定对象的内部结构' },
      { title: 'OpenJDK 8u - oop.hpp', url: 'https://raw.githubusercontent.com/openjdk/jdk8u/master/hotspot/src/share/vm/oops/oop.hpp', supports: 'HotSpot 对象头实现：volatile markOop _mark 与 Klass* / narrowKlass 类型指针' },
      { title: 'OpenJDK 8u - collectedHeap.hpp', url: 'https://raw.githubusercontent.com/openjdk/jdk8u/master/hotspot/src/share/vm/gc_interface/collectedHeap.hpp', supports: 'allocate_from_tlab 快路径与 slow 路径、TLAB 是 thread-local allocation buffer' },
      { title: 'Java HotSpot VM Performance Enhancements - Oracle', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/vm/performance-enhancements-7.html', supports: '逃逸分析的状态分类、标量替换消除分配；官方明确不会把堆分配替换成栈分配' }
    ]
  },
  {
    id: 'jvm-references-gc-algorithms',
    title: '强、软、弱、虚四种引用有什么区别？常见 GC 算法有哪些？',
    category: 'JVM',
    date: '2026-12-01',
    time: '23:14',
    read: 9,
    hot: true,
    tags: ['JVM', '引用类型', 'GC算法'],
    summary: '强可达对象不会因内存不足被回收；软引用由 GC 根据内存需求酌情清除，弱引用在可达性变化后清除，虚引用只用于回收后的通知。算法主干是标记-清除、复制、标记-整理，分代是把它们组合起来。',
    sections: [
      { h: '30 秒速答', html: '<p>按可达性从强到弱背：<strong>强 → 软 → 弱 → 虚 → 不可达</strong>。强引用在就不会回收；软引用适合内存敏感缓存；弱引用不阻止 key/value 被回收；虚引用拿不到对象，只用于善后通知。GC 算法三种：<strong>标记-清除、复制、标记-整理</strong>，现代收集器用分代把它们组合起来。</p>' },
      { h: '四种引用的准确说法', html: '<p>Java 8 的 <code>java.lang.ref</code> 包说明得很清楚：包里提供的是<strong>三种引用对象</strong>——软、弱、虚；<strong>强可达不是一种 Reference 子类</strong>，它是「能沿普通引用被线程访问到」的状态。这是比背「四种引用类」更准的说法。</p><ul><li><strong>强可达</strong>：<code>An object is strongly reachable if it can be reached by some thread without traversing any reference objects.</code> 新对象默认强可达。</li><li><strong>软可达</strong>：不是强可达，但能沿软引用到达。官方定位：<code>Soft references are for implementing memory-sensitive caches</code>，GC 根据内存需求自行决定是否清除。</li><li><strong>弱可达</strong>：既不强也不软，只能沿弱引用到达；弱引用被清除后对象才有资格进入 finalize。官方定位：<code>weak references are for implementing canonicalizing mappings</code>，典型是 <code>WeakHashMap</code>。</li><li><strong>虚可达</strong>：前面都不是，已 finalize，且有虚引用指向它。官方定位：<code>phantom references are for scheduling post-mortem cleanup actions</code>，需配合 <code>ReferenceQueue</code> 收到通知。</li><li><strong>不可达</strong>：<code>unreachable, and therefore eligible for reclamation</code>。</li></ul>' },
      { h: '三种基础算法怎么选', html: '<ul><li><strong>标记-清除</strong>：先标记存活，再清除未标记的。CMS 就是 concurrent mark-sweep；它把大部分标记与清理工作和应用线程并发执行，代价是会产生空闲块，分配不满足时出现 <code>concurrent mode failure</code>（官方 GC 调优指南）。</li><li><strong>复制</strong>：把存活对象复制到另一块区域。年轻代在 Eden 与两个 Survivor 之间复制，<code>One survivor space is empty at any time, and serves as the destination of any live objects in eden</code>。成本与存活对象数量成正比，适合「大部分对象朝生夕死」的区域。</li><li><strong>标记-整理</strong>：把存活对象向一端移动后清理边界外内存。官方把老年代的多线程整理称为 <code>parallel compaction</code>。</li></ul><p><strong>分代不是第四种算法</strong>，而是把算法按对象年龄组合：Oracle 说 <code>generational collection exploits several empirically observed properties</code>，核心是弱分代假说——<code>most objects survive for only a short period of time</code>。</p>' },
      { h: '场景与取舍', html: '<p>做缓存且希望内存紧张时自动释放 → 软引用；做 key 不阻塞回收的映射 → 弱引用；需要对象回收后收到通知做清理 → 虚引用 + <code>ReferenceQueue</code>。选收集器同理：响应时间优先、能接受与 GC 共享 CPU → CMS/G1；吞吐优先、停顿要求宽松 → Parallel；小数据集 → Serial。官方建议先让 VM 自己选，调堆仍不达标再换收集器。</p>' },
      { h: '高频追问', html: '<p><strong>Q：循环引用的对象能被回收吗？</strong> A：能。官方判定标准是「无法从运行程序中的任何指针到达」，不是「有没有对象引用我」。互相引用但整体不可达的两个对象都会被回收。</p><p><strong>Q：软引用对象一定不会被回收吗？</strong> A：不一定。<code>cleared at the discretion of the garbage collector in response to memory demand</code>，内存紧张时会被清除。</p>' },
      { h: '易错点', html: '<ul><li>把「四种引用」说成四个 Reference 子类——强可达不是引用对象类型。</li><li>说虚引用能拿到对象本身：它的用途是收到回收通知，不是访问对象。</li><li>把「分代收集」当成一种独立算法，答不出它是算法组合 + 弱分代假说。</li></ul>' }
    ],
    sourceHints: [
      { title: '面试必杀技：图解 JVM 垃圾回收机制与核心算法（中篇）', url: 'https://devpress.csdn.net/v1/article/detail/159202580', note: '公开面试向文章，按「面试官追问」组织四种引用与 GC 算法' },
      { title: 'JVM 高频八股文：从内存区域到垃圾回收，一篇搞懂常见面试题', url: 'https://devpress.csdn.net/v1/article/detail/160774140', note: '公开面试题清单，含四种引用与三种算法' },
      { title: 'Java 面试高频知识点汇总：垃圾回收（GC）机制专题', url: 'https://cloud.tencent.com/developer/article/1704592', note: '公开高频题整理' }
    ],
    refs: [
      { title: 'java.lang.ref package summary (Java Platform SE 8) - Oracle', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/ref/package-summary.html', supports: '强/软/弱/虚/不可达五级可达性的权威定义与各自用途' },
      { title: 'HotSpot VM Garbage Collection Tuning Guide, 3 Generations - Oracle', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/vm/gctuning/generations.html', supports: '弱分代假说、年轻代 Eden/Survivor 复制、minor/major collection 定义' },
      { title: '8 Concurrent Mark Sweep Collector - Oracle', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/vm/gctuning/cms.html', supports: 'CMS 并发标记清理、concurrent mode failure、floating garbage' },
      { title: '5 Available Collectors - Oracle', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/vm/gctuning/collectors.html', supports: 'Serial/Parallel/CMS/G1 的定位与选择建议、parallel compaction' }
    ]
  },
  {
    id: 'jvm-promotion-gc-types',
    title: '对象什么时候进入老年代？Minor、Major、Full GC 有什么区别？',
    category: 'JVM',
    date: '2026-12-01',
    time: '23:16',
    read: 8,
    hot: true,
    tags: ['JVM', '分代', 'GC'],
    summary: '对象在 Eden 出生，Minor GC 存活后复制到 Survivor 并累计年龄；达到 VM 动态选择的阈值，或 Survivor 装不下，就进入老年代。Oracle 官方口径：minor collection 只收年轻代，major collection 收整个堆。',
    sections: [
      { h: '30 秒速答', html: '<p>堆分年轻代和老年代，年轻代再分 Eden 和两个 Survivor。对象大多在 Eden 出生；<strong>Minor GC 只收年轻代</strong>，存活对象复制到 Survivor 并增加「年龄」，达到阈值或 Survivor 放不下就晋升老年代；老年代满了做 <strong>major collection，回收整个堆</strong>。先说口径：<code>Major GC</code> / <code>Full GC</code> 在不同资料里定义不完全一致。</p>' },
      { h: '为什么要分代', html: '<p>Oracle 的原话：<code>the weak generational hypothesis, which states that most objects survive for only a short period of time</code>。基于此，<code>The vast majority of objects are allocated in a pool dedicated to young objects (the young generation), and most objects die there.</code> 所以只扫年轻代就能用很小的成本换回大量空间，老年代回收频率低，但单次成本更高。</p>' },
      { h: '晋升路径（按官方说法）', html: '<ol><li><strong>复制次数达到阈值</strong>：官方说 <code>At each garbage collection, the virtual machine chooses a threshold number, which is the number times an object can be copied before it is tenured. This threshold is chosen to keep the survivors half full.</code> 可用 <code>-XX:+PrintTenuringDistribution</code> 观察。网上常背的「默认 15」是特定版本/配置的说法，<strong>不要当规范常量</strong>。</li><li><strong>Survivor 装不下</strong>：官方明确 <code>If survivor spaces are too small, copying collection overflows directly into the tenured generation.</code></li><li><strong>老年代最终被填满</strong>：触发 <code>major collection</code>，<code>in which the entire heap is collected</code>，耗时通常远大于 minor。</li></ol>' },
      { h: '三个术语的口径', html: '<p>Oracle GC 调优指南定义：<code>minor collection</code> 只回收年轻代；<code>major collection</code> 回收整个堆。而 <code>jstat -gcutil</code> 里的 <code>FGC</code> 官方解释是 <code>Number of full GC events</code>。所以面试时最稳的答法是：<strong>先声明自己按哪种口径</strong>，再说「具体是否连带回收方法区/元空间取决于收集器和版本」，不要把三个词当同义词直接背。</p>' },
      { h: '场景与取舍', html: '<p>官方给出的取舍很直接：<code>The bigger the young generation, the less often minor collections occur. However, for a bounded heap size, a larger young generation implies a smaller tenured generation, which will increase the frequency of major collections.</code> 所以调年轻代不是越大越好，要看对象生命周期分布。</p>' },
      { h: '高频追问', html: '<p><strong>Q：为什么要两个 Survivor 区？</strong> A：<code>One survivor space is empty at any time, and serves as the destination of any live objects in eden; the other survivor space is the destination during the next copying collection.</code> 复制式回收保证存活对象在目标区连续存放，避免碎片。</p><p><strong>Q：Minor GC 时老年代引用年轻代对象怎么办？</strong> A：实现上用记忆集/卡表记录跨代引用，把这些区域作为额外根来源，避免每次扫全老年代。</p>' },
      { h: '易错点', html: '<ul><li>把晋升条件简化成「年龄到了 15」——阈值由 VM 动态选择，且还有 Survivor 溢出路径。</li><li>把 Major GC 和 Full GC 当跨版本通用的同义词，不声明口径。</li><li>说 Minor GC 会清理整个堆——官方定义只收年轻代。</li></ul>' }
    ],
    sourceHints: [
      { title: '阿里字节跳动 90% 被问到的 JVM 面试题', url: 'https://cloud.tencent.com/developer/article/1737980', note: '公开高频题整理，含「对象如何晋升到老年代」原题' },
      { title: 'JVM 常见面试题解析', url: 'https://developer.cloud.tencent.com/article/1479091', note: '公开面试题，含「一次完整的 GC 流程是怎样的，对象如何晋升到老年代」' },
      { title: 'JVM 如何判断对象可以被回收，分代收集如何工作？', url: 'https://mianshidashi.cn/interview-questions/alibaba/backend-development/alibaba-java-jvm-e50b9c71', note: '公开面经题，明确阿里后端岗位' },
      { title: '从实际案例聊聊 Java 应用的 GC 优化', url: 'https://tech.meituan.com/2017/12/29/jvm-optimize.html', note: '美团技术团队公开文章，含晋升阈值实战解释' }
    ],
    refs: [
      { title: 'HotSpot VM Garbage Collection Tuning Guide, 3 Generations - Oracle', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/vm/gctuning/generations.html', supports: '弱分代假说、minor/major collection 官方定义、Survivor 复制与晋升机制' },
      { title: '4 Sizing the Generations - Oracle', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/vm/gctuning/sizing.html', supports: '阈值由 VM 动态选择、Survivor 过小直接溢出到老年代、年轻代大小取舍' },
      { title: 'jstat - Oracle Java SE 8 Tools Reference', url: 'https://docs.oracle.com/javase/8/docs/technotes/tools/unix/jstat.html', supports: 'FGC = Number of full GC events；YGC/OU 等列含义' }
    ]
  },
  {
    id: 'jvm-oom-troubleshooting',
    title: '线上 OOM 怎么排查？内存泄漏和瞬时溢出怎么区分？',
    category: 'JVM',
    date: '2026-12-01',
    time: '23:18',
    read: 9,
    hot: true,
    tags: ['JVM', 'OOM', '线上排查'],
    summary: '三步：先看 OOM 详情消息定位是哪块内存；开启 -XX:+HeapDumpOnOutOfMemoryError 保留现场；用 jstat 看 GC 曲线、jmap 抓 HPROF 快照。不加区分地加内存是最慢的路径。',
    sections: [
      { h: '30 秒速答', html: '<p>背这条链路：<strong>先读异常详情消息 → 开自动 dump 保留现场 → jstat 看 GC 曲线 → jmap 抓堆 → 用 MAT/jhat 看支配树和引用链</strong>。区分泄漏和瞬时溢出看老年代占用：<code>jstat -gcutil</code> 的 <code>O</code> 在 <code>FGC</code> 后仍持续上涨，偏向泄漏；一次性冲高、回收后回落，偏向瞬时大对象。</p>' },
      { h: '第一步：按详情消息分区', html: '<ul><li><code>Java heap space</code>：对象无法在 Java 堆分配。官方特意强调 <code>This error does not necessarily imply a memory leak</code>，可能只是堆配置太小。</li><li><code>GC Overhead limit exceeded</code>：官方定义为 GC 占用超过约 98% 时间、每次回收不足 2% 堆、且持续最近 5 次连续 GC。典型原因是存活数据几乎占满堆。</li><li><code>Metaspace</code>：类元数据（native memory）耗尽，受 <code>MaxMetaSpaceSize</code> 限制。</li><li><code>Compressed class space</code>：压缩类指针空间耗尽，受 <code>CompressedClassSpaceSize</code> 限制。</li><li><code>Requested array size exceeds VM limit</code>：申请的数组超过 VM 实现上限，与堆大小无关。</li><li><code>Out of swap space?</code>：native heap 分配失败，伴随 fatal error log。</li></ul>' },
      { h: '第二步：保留现场并取快照', html: '<p><code>-XX:+HeapDumpOnOutOfMemoryError</code>：官方说 <code>There is no overhead in running with this option, so it can be useful for production systems</code>，OOM 时自动生成 HPROF 堆转储；<code>-XX:HeapDumpPath=</code> 指定目录。</p><p>手工抓：<code>jmap -dump:format=b,file=heap.hprof &lt;pid&gt;</code>；<code>live</code> 子选项表示只导出存活对象。注意 jmap 官方文档标注该工具 <code>experimental and unsupported</code>，大堆抓取开销大，生产优先用自动 dump。</p><p>看趋势：<code>jstat -gcutil</code> 官方列含义里 <code>O</code> 是老年代占用率，<code>YGC</code>/<code>FGC</code> 是年轻代/Full GC 次数，<code>FGCT</code> 是 Full GC 总耗时。</p>' },
      { h: '场景与取舍', html: '<p><strong>内存泄漏</strong>：每次 GC 后老年代占用仍逐步抬升，最终 OOM；常见原因是对象被长期持有（静态集合、未清理的线程本地变量等）。<strong>瞬时溢出</strong>：一次性申请超大数组/大对象，old 区冲高，回收后明显回落。前者改代码引用链，后者改批量大小或拆分处理——两者都靠加堆只会把问题推后。</p>' },
      { h: '高频追问', html: '<p><strong>Q：GC overhead limit exceeded 能关掉吗？</strong> A：<code>-XX:-UseGCOverheadLimit</code> 可以关，官方也写了这个开关；但它只是让 JVM 不再抛这个保护性 OOM，存活数据几乎占满堆的根因没变。</p><p><strong>Q：拿到 hprof 之后看什么？</strong> A：先找占内存最大的对象及其引用链，确认是谁把它拴住不让回收；<code>jhat</code> 可以对 HPROF 做基础分析，生产更常用 MAT。</p>' },
      { h: '易错点', html: '<ul><li>把 <code>StackOverflowError</code> 当成 OOM 的一种——它不是 <code>OutOfMemoryError</code>。</li><li>看到 <code>Java heap space</code> 就断定是内存泄漏，忽略「可能只是堆太小」这一官方说明。</li><li>没开自动 dump，重启服务后再想查——现场已经没了。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Java 线上问题排查面试高频题（CPU100%、OOM、接口慢）', url: 'https://blog.csdn.net/weixin_43016432/article/details/160815223', note: '公开题集，明确「OOM 是 Java 面试必问问题」' },
      { title: 'JVM 出现 OOM 的八种原因及解决办法', url: 'https://blog.51cto.com/u_16213586/14628538', note: '公开面试问答整理，含面试官追问示例' },
      { title: '字节二面：服务半夜炸了，我说加内存，面试官当场黑脸', url: 'https://www.cioage.com/article/849371.html', note: '公开面经，明确字节二面场景' }
    ],
    refs: [
      { title: 'Understand the OutOfMemoryError Exception - Oracle Java SE 8 Troubleshooting Guide', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/troubleshoot/memleaks002.html', supports: '各类 OOM 详情消息的官方解释，含 98%/2%/5 次 GC 的 GC overhead 定义' },
      { title: 'The -XX:HeapDumpOnOutOfMemoryError Option - Oracle Troubleshooting Guide', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/troubleshoot/clopts001.html', supports: '自动堆转储无运行开销、适合生产；HeapDumpPath 用法' },
      { title: 'jmap - Oracle Java SE 8 Tools Reference', url: 'https://docs.oracle.com/javase/8/docs/technotes/tools/unix/jmap.html', supports: 'dump 的 format=b/file/live 参数；工具为 experimental and unsupported' },
      { title: 'jstat - Oracle Java SE 8 Tools Reference', url: 'https://docs.oracle.com/javase/8/docs/technotes/tools/unix/jstat.html', supports: '-gcutil 的 O/YGC/FGC/FGCT 列含义' }
    ]
  },
  {
    id: 'java-oop-three-features',
    title: '面向对象三大特性是什么？多态的前提和实现原理？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:25',
    read: 5,
    hot: true,
    tags: ['面向对象', '封装', '继承', '多态'],
    summary: '封装隐藏实现、继承复用并扩展、多态让同一调用按对象实际类型执行；多态三前提是继承/实现、重写、父类引用指向子类对象。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>封装</strong>是把数据和操作数据的方法绑定、属性私有化并只暴露公共方法；<strong>继承</strong>是子类复用并扩展父类；<strong>多态</strong>是同一行为在不同对象上有不同表现。多态的前提有三条：继承或实现、子类重写、父类引用指向子类对象。底层靠<strong>动态绑定</strong>：JVM 按变量所指对象的实际类型调用方法，而不是按变量声明类型。</p>' },
      { h: '为什么这么设计', html: '<p>官方教程的原话是：JVM calls the appropriate method for the object that is referred to in each variable. It does not call the method that is defined by the variable\'s type，这叫 virtual method invocation。所以 <code>Animal a = new Dog(); a.sound();</code> 执行的是 Dog 的实现。封装让调用方不依赖实现细节，继承复用共同代码，多态让新增子类时调用方代码不用改——这是开闭思想在语言层面的落地。</p>' },
      { h: '场景与取舍', html: '<ul><li>多个类有共同状态和方法、且是「is-a」关系 → 继承或抽象类；</li><li>不相关类要有同一能力、需要多实现 → 接口；</li><li>只是想复用代码而非表达类型关系 → 优先组合，避免继承带来的强耦合和封装破坏。</li></ul><p>Java 类只支持单继承，多实现用接口补齐；这是语言设计上避免菱形继承歧义的选择。</p>' },
      { h: '高频追问', html: '<ul><li><strong>多态有哪两种？</strong> 重载是编译期多态（静态分派），重写是运行期多态（动态分派）。</li><li><strong>向上/向下转型？</strong> 向上转型自动发生；向下转型要强转，先用 <code>instanceof</code> 判断，否则 <code>ClassCastException</code>。</li><li><strong>属性有多态吗？</strong> 没有，字段按声明类型访问，只有实例方法参与动态分派。</li></ul>' },
      { h: '易错点', html: '<p><code>private</code>、<code>static</code>、<code>final</code> 方法不参与重写；构造方法是给对象初始化的，也不能被重写。把「重载」说成多态的全部，是常见扣分点。</p>' }
    ],
    sourceHints: [
      { title: 'Java 面向对象基础面试题整理', url: 'https://devpress.csdn.net/v1/article/detail/160113974', note: '三大特性、重载重写、多态前提逐条列出' },
      { title: 'Java 经典面试题（腾讯云）', url: 'https://cloud.tencent.com/developer/article/1746107', note: '面向对象特性与覆盖/重载题' },
      { title: 'Java 基础面试背诵版（阿里云）', url: 'https://developer.aliyun.com/article/1735365', note: '含多态底层实现原理追问' }
    ],
    refs: [
      { title: 'Polymorphism - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/IandI/polymorphism.html', supports: 'JVM 按变量所指对象实际类型调用方法（virtual method invocation）' },
      { title: 'Overriding and Hiding Methods - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/IandI/override.html', supports: '重写规则、静态方法是隐藏不是重写' }
    ]
  },
  {
    id: 'java-overload-vs-override',
    title: '重载（Overload）和重写（Override）有什么区别？能否按返回值区分重载？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:26',
    read: 5,
    hot: true,
    tags: ['重载', '重写', '方法签名'],
    summary: '重载发生在同一个类、参数列表不同、编译期决定；重写发生在父子类、签名相同、运行期按对象实际类型决定。返回值不参与方法签名，不能用来区分重载。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>重载</strong>：同一个类中方法名相同、参数列表不同，编译期就能确定调哪个；<strong>重写</strong>：子类重新实现父类方法，方法名和参数完全相同，运行期按对象实际类型决定。官方定义的方法签名只有<strong>方法名 + 参数类型</strong>，<strong>不包含返回值</strong>，所以不能只靠返回值不同来重载。</p>' },
      { h: '展开对比', html: '<ul><li>发生位置：重载在同类（或子类重载继承来的方法）；重写在父子类/接口实现之间。</li><li>参数：重载必须不同（个数、类型、顺序）；重写必须完全相同。</li><li>返回值：重载无要求；重写要相同或为其子类型（协变返回）。</li><li>权限/异常：重写不能缩小访问权限，不能抛出更宽泛的受检异常；重载无此限制。</li><li>绑定时机：重载编译期，重写运行期。</li></ul><p>官方教程明确：The compiler does not consider return type when differentiating methods，所以 <code>int f(int a)</code> 和 <code>String f(int a)</code> 不能共存。</p>' },
      { h: '场景与取舍', html: '<p>重载适合「同一动作、不同入参」，如 <code>draw(String)</code> / <code>draw(int)</code>；重写适合「同一契约、不同实现」，如不同子类各自的 <code>draw()</code>。官方也提醒重载应克制使用，参数列表太接近会损害可读性。</p>' },
      { h: '高频追问', html: '<ul><li><strong>静态方法能重写吗？</strong> 不能。子类同名静态方法只是<strong>隐藏</strong>父类静态方法，调用哪个由引用所在的类决定。</li><li><strong>加 @Override 有什么用？</strong> 让编译器检查是否真的重写了父类/接口方法，写错签名直接编译报错。</li><li><strong>构造方法能重写吗？</strong> 不能，构造方法名必须与类名相同，不能被继承。</li></ul>' },
      { h: '易错点', html: '<p>把「子类重载了父类方法」说成重写是最常见的错。官方教程原话：such overloaded methods neither hide nor override the superclass instance methods——它们只是子类自己的新方法。</p>' }
    ],
    sourceHints: [
      { title: 'Java 经典面试题（腾讯云）', url: 'https://cloud.tencent.com/developer/article/1746107', note: '覆盖与重载的区别、返回值能否构成重载' },
      { title: 'Java 基础面试题大总结(2)（阿里云）', url: 'https://developer.aliyun.com/article/929213', note: '重载/重写规则与返回值陷阱' },
      { title: 'Java 最全八股文速通（GitCode）', url: 'https://gitcode.csdn.net/69c4d28c0a2f6a37c59abd84.html', note: '必背对比表' }
    ],
    refs: [
      { title: 'Defining Methods - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/methods.html', supports: '方法签名 = 名字 + 参数类型；编译器不考虑返回值，因此不能按返回值重载' },
      { title: 'Overriding and Hiding Methods - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/IandI/override.html', supports: '重写规则、协变返回、访问权限、@Override、静态方法是隐藏' }
    ]
  },
  {
    id: 'java-abstract-class-vs-interface',
    title: '抽象类和接口有什么区别？什么时候用哪个？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:27',
    read: 6,
    hot: true,
    tags: ['抽象类', '接口', '设计'],
    summary: '抽象类表达 is-a、复用共同状态与代码、只能单继承；接口表达 can-do、定义行为契约、可以多实现。Java 8 起接口还能用 default 方法在不破坏老实现的前提下演进。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>抽象类</strong>：不能被实例化，可以有非 static/final 的字段、具体方法和抽象方法，子类只能继承一个。表达「是什么」，用于代码复用。<strong>接口</strong>：字段隐式是 <code>public static final</code>，方法默认 public，Java 8 起可有 default/static 方法；类可以实现多个。表达「能做什么」，用于定义规范。选哪种：有共同状态和代码复用选抽象类；不相关类要有同一行为、需要多实现选接口。</p>' },
      { h: '为什么这么设计', html: '<p>官方教程给出的选用标准是：想在紧密相关的类之间共享代码、需要非 public 的成员或非静态非 final 字段 → 抽象类；想让不相关的类实现同一行为、只想规定行为不关心实现、想利用多继承的类型能力 → 接口。JDK 里 <code>HashMap</code> 既实现多个接口，又继承抽象类 <code>AbstractMap</code>，就是两种手段并用。</p>' },
      { h: '场景与取舍', html: '<ul><li>模板方法、骨架实现（如 <code>AbstractMap</code>）→ 抽象类。</li><li>跨体系能力（<code>Comparable</code>、<code>Cloneable</code>）→ 接口。</li><li>接口升级且不想改所有实现类 → Java 8 的 default 方法，它保证二进制兼容。</li></ul><p>注意 interface 多实现只多继承「类型」，并不会获得多份状态实现。</p>' },
      { h: '高频追问', html: '<ul><li><strong>接口能有普通方法吗？</strong> Java 8 起可以，用 <code>default</code> 修饰；接口里的 default 方法隐式 public。</li><li><strong>两个接口有同名 default 方法怎么办？</strong> 实现类必须显式重写来消歧，可以用 <code>接口名.super.方法()</code> 调用指定实现。</li><li><strong>抽象类能有静态方法吗？</strong> 能，用类名调用。</li></ul>' },
      { h: '易错点', html: '<p>别背「接口里全是抽象方法」——那是 Java 7 及以前的说法。也别说「接口不能有实现」——default 方法就是实现。答题时先加版本限定，再展开差异。</p>' }
    ],
    sourceHints: [
      { title: 'Java 面试八股文宝典之基础篇（腾讯云）', url: 'https://cloud.tencent.com/developer/article/2224167', note: '接口与抽象类对比、设计目的差异' },
      { title: 'Java 基础面试背诵版（阿里云）', url: 'https://developer.aliyun.com/article/1735365', note: '必背对比表与何时用谁' },
      { title: 'Java 高频考点（牛客博客）', url: 'https://blog.nowcoder.net/n/afcc46ffee82478dbcc1613b66327c72', note: '同题出现' }
    ],
    refs: [
      { title: 'Abstract Methods and Classes - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/IandI/abstract.html', supports: '抽象类不可实例化、字段与方法规则、抽象类 vs 接口的选用标准' },
      { title: 'Default Methods - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/IandI/defaultmethods.html', supports: 'default 方法为接口新增功能并保证二进制兼容' }
    ]
  },
  {
    id: 'java-final-finally-finalize',
    title: 'final、finally、finalize 有什么区别？final 修饰类、方法、变量分别是什么含义？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:28',
    read: 5,
    hot: true,
    tags: ['final', 'finally', 'finalize'],
    summary: '三者的相似只是拼写：final 是限制不可变的关键字，finally 是异常处理的清理块，finalize 是已废弃的 GC 回调。',
    sections: [
      { h: '30 秒速答', html: '<p><code>final</code> 是关键字：修饰变量表示赋值后不能重新赋值，修饰方法表示不能被重写，修饰类表示不能被继承。<code>finally</code> 是 try 语句的清理块，try 退出时总会执行（JVM 直接退出除外）。<code>finalize</code> 是 Object 的方法，GC 判定对象不可达时可能回调，<strong>Java 9 起已废弃</strong>。三者没有逻辑关系。</p>' },
      { h: '展开', html: '<p>final 修饰引用类型时，是<strong>引用不可变、对象内容可变</strong>：<code>final List&lt;String&gt; l = new ArrayList&lt;&gt;();</code> 不能再让 l 指向别的 List，但可以 <code>l.add()</code>。<code>static final</code> 组合用来定义常量；若基本类型或字符串的值在编译期已知，编译器会做常量折叠。</p><p>JDK 17 的 Object Javadoc 对 finalize 的废弃理由写得很直白：the finalization mechanism is inherently problematic——可能带来性能问题、死锁、挂起、资源泄漏，且调用时机没有保证。替代方案是 try-with-resources、<code>Cleaner</code> 与 <code>PhantomReference</code>。</p>' },
      { h: '场景与取舍', html: '<ul><li>定义不可变配置、常量 → <code>static final</code>；</li><li>禁止类被继承（如不可变值类）→ <code>final class</code>；</li><li>释放流、连接、锁 → <code>finally</code> 或更推荐的 try-with-resources；</li><li>清理堆外资源 → 显式 close + <code>Cleaner</code>，不要依赖 finalize。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>final 变量一定在声明时赋值吗？</strong> 不一定，空白 final 可以在构造器或初始化块中赋值，但必须保证使用前已赋值。</li><li><strong>final 对象一定不可变吗？</strong> 不是，只有引用不可变；对象字段仍可改。</li><li><strong>finally 一定执行吗？</strong> 官方教程：try/catch 执行期间 JVM 退出时不执行。</li></ul>' },
      { h: '易错点', html: '<p>把 finalize 说成「Java 的析构函数」是典型错误：它的调用时机不确定，甚至可能永不调用。资源释放必须显式进行。</p>' }
    ],
    sourceHints: [
      { title: 'Java 关键字深度解析：static、final、volatile', url: 'https://blog.csdn.net/weixin_42638178/article/details/165014963', note: 'final/finally/finalize 面试三连问' },
      { title: 'Java 核心关键字：final、static、volatile、synchronized、transient（阿里云）', url: 'https://developer.aliyun.com/article/1719635', note: 'final 修饰类/方法/变量与并发语义' }
    ],
    refs: [
      { title: 'Understanding Class Members - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/classvars.html', supports: 'final 表示字段值不可变、static final 定义常量、编译期常量折叠' },
      { title: 'JLS 8 §4.12.4 final Variables / §8.1.1.2 final Classes', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-4.html#jls-4.12.4', supports: 'final 变量的单次赋值约束与 final 类不可继承' },
      { title: 'Object (Java SE 17 JDK 17) - finalize()', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/Object.html', supports: 'finalize 自 Java 9 标记 @Deprecated 及废弃理由' },
      { title: 'The finally Block - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/essential/exceptions/finally.html', supports: 'finally 在 try 退出时执行，JVM 退出时可能不执行' }
    ]
  },
  {
    id: 'java-static-keyword',
    title: 'static 关键字有什么用？静态方法能访问非静态成员吗？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:29',
    read: 5,
    hot: false,
    tags: ['static', '类变量', '类方法'],
    summary: 'static 让成员属于类而非对象：所有实例共享一份静态变量，静态方法不依赖实例，因此不能直接访问实例成员或使用 this。',
    sections: [
      { h: '30 秒速答', html: '<p><code>static</code> 修饰的字段/方法属于<strong>类</strong>而不是某个对象：静态变量在内存中只有一份，所有实例共享；静态方法用类名调用。<strong>静态方法不能直接访问实例变量或实例方法，也不能用 this</strong>，因为调用时可能还没有实例——必须通过对象引用访问。static 还用于定义常量：<code>static final double PI = 3.14;</code>。</p>' },
      { h: '展开', html: '<p>官方教程给了四条组合规则：实例方法可直接访问实例变量/方法和类变量/类方法；类方法可直接访问类变量/类方法，<strong>不能</strong>直接访问实例变量或实例方法。教程还说明，虽然可以用对象引用写 <code>myBike.numberOfBicycles</code>，但不推荐，因为看不出它是类变量。</p>' },
      { h: '场景与取舍', html: '<p>工具方法（<code>Math.max</code>）、计数器、全局配置适合静态；但静态变量是共享可变状态，多线程下要自己保证线程安全。不要为了「调用方便」把依赖实例状态的方法改成 static，那会破坏可测试性。</p>' },
      { h: '高频追问', html: '<ul><li><strong>静态方法能重写吗？</strong> 不能。子类同名静态方法只是隐藏，调用版本由引用类型决定。</li><li><strong>静态代码块何时执行？</strong> 随类的初始化执行，常用于初始化静态资源。</li><li><strong>static 内部类和非静态内部类区别？</strong> 非静态内部类持有外部类实例的引用，静态内部类不持有。</li></ul>' },
      { h: '易错点', html: '<p>编译期常量若值在编译期已知，会被直接内联到调用方；因此常量值变化后，使用它的类需要重新编译才能看到新值。这是官方教程明确指出的。</p>' }
    ],
    sourceHints: [
      { title: 'Java 面向对象基础面试题整理', url: 'https://devpress.csdn.net/v1/article/detail/160113974', note: '静态变量 vs 实例变量' },
      { title: 'Java 核心关键字：final、static 等（阿里云）', url: 'https://developer.aliyun.com/article/1719635', note: 'static 类级共享与面试高频点' },
      { title: '这些年背过的面试题——Java基础篇（腾讯新闻）', url: 'https://news.qq.com/rain/a/20240428A012XA00', note: 'static 与 final 基础题' }
    ],
    refs: [
      { title: 'Understanding Class Members - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/classvars.html', supports: '静态变量类级共享、类方法不能直接访问实例成员、static final 常量与编译期内联' },
      { title: 'Overriding and Hiding Methods - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/IandI/override.html', supports: '静态方法是隐藏而非重写' }
    ]
  },
  {
    id: 'java-pass-by-value',
    title: 'Java 是值传递还是引用传递？为什么对象传进去能改属性？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:30',
    read: 6,
    hot: true,
    tags: ['值传递', '参数传递', '引用类型'],
    summary: 'Java 只有值传递。基本类型传的是数值副本，引用类型传的是引用副本；所以能改对象字段，但不能让调用方的引用改指向新对象。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>Java 只有值传递，没有引用传递。</strong>基本类型传的是值的副本；对象/数组传的是「引用（地址）的副本」。因此方法内可以修改对象字段——因为副本和实参指向同一个对象；但把形参重新赋值为新对象，不会影响调用方的引用。</p>' },
      { h: '为什么对象属性能被改', html: '<p>官方教程在 Passing Reference Data Type Arguments 里写得非常清楚：引用类型也是 by value，方法返回后传入的引用仍指向原对象；但对象字段可以在方法里被修改。例子里 <code>moveCircle</code> 先改 <code>circle</code> 的 x/y（调用方看得见），再执行 <code>circle = new Circle(0,0)</code>（只改了副本，调用方看不见）。JLS 也说明：两个变量持有同一对象的引用时，通过其中一个修改对象状态，可以通过另一个观察到。</p>' },
      { h: '场景与取舍', html: '<p>想让调用方看到修改后的基本类型值 → 用返回值、数组/容器或原子类包装；想让调用方看到对象状态变化 → 直接改对象字段，但要注意副作用和线程安全。不可变对象（String、包装类）传进去「改不了」，是因为对象本身不可变，不是因为传递机制不同。</p>' },
      { h: '高频追问', html: '<ul><li><strong>方法内把引用指向新对象，外部会变吗？</strong> 不会，这正是值传递的证据。</li><li><strong>交出对象引用安全吗？</strong> 不安全，调用方拿到同一对象就能改它；不希望被改就传不可变对象或防御性拷贝。</li><li><strong>String 传进去拼接为什么无效？</strong> String 不可变，拼接产生新对象并让形参改指向，原引用不变。</li></ul>' },
      { h: '易错点', html: '<p>「基本类型值传递、引用类型引用传递」是标准错误答案。正确的说法是：两者都是值传递，只是值的种类不同（数值 / 引用）。</p>' }
    ],
    sourceHints: [
      { title: '一文搞懂 Java 值传递与引用传递的核心区别（腾讯云）', url: 'https://cloud.tencent.com/developer/article/2611132', note: '经典面试陷阱题' },
      { title: '值传递 OR 引用传递？大部分人都答错了（腾讯云）', url: 'https://cloud.tencent.com.cn/developer/article/2449375', note: '明确指出常见错误答案' },
      { title: '面试再问值传递与引用传递（CSDN Java技术栈）', url: 'https://javastack.blog.csdn.net/article/details/106068337', note: '含 String/数组等陷阱' }
    ],
    refs: [
      { title: 'Passing Information to a Method or a Constructor - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/arguments.html', supports: '基本类型与引用类型都是 by value；对象字段可改、引用重新赋值不影响调用方' },
      { title: 'JLS 8 §4.3.1 Objects', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-4.html#jls-4.3.1', supports: '多个引用指向同一对象时，经一个引用修改状态可被另一个观察到' }
    ]
  },
  {
    id: 'java-equals-vs-double-eq',
    title: '== 和 equals() 有什么区别？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:31',
    read: 4,
    hot: true,
    tags: ['equals', '==', '对象相等'],
    summary: '== 比较基本类型的值或引用类型的地址；equals() 是 Object 的方法，默认也是比地址，String、Integer 等重写后比较内容。',
    sections: [
      { h: '30 秒速答', html: '<p><code>==</code> 是运算符：两边是基本类型时比值，是引用类型时比地址（是不是同一个对象）。<code>equals()</code> 是 <code>Object</code> 的方法：Object 的默认实现等价于 <code>x == y</code>，但 <code>String</code>、<code>Integer</code> 等重写后比较的是内容。业务上判断内容相等一律用 <code>equals()</code>。</p>' },
      { h: '展开', html: '<p>Object.equals 的 Javadoc 明确：Object 版本对非 null 引用 x、y，只有当 x 和 y 指向同一对象时才返回 true。重写后的 equals 必须满足自反、对称、传递、一致，且 <code>x.equals(null)</code> 为 false；同时一般必须重写 hashCode，以维持「相等对象必须有相等哈希码」的契约。</p>' },
      { h: '场景与取舍', html: '<ul><li>判断两个引用是不是同一对象 → <code>==</code>；</li><li>判断字符串/数值内容是否相等 → <code>equals()</code>；</li><li>自己定义的类要做内容比较 → 重写 equals 和 hashCode。</li></ul><p>调用 <code>常量.equals(变量)</code> 可避免变量为 null 时 NPE；或使用 <code>Objects.equals(a, b)</code>。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么 String 不能用 == 比内容？</strong> String 是引用类型，== 比地址；只有常量池复用时地址才可能相同，运行时拼接出来的字符串地址不同。</li><li><strong>hashCode 相同意味着 equals 吗？</strong> 不意味着，哈希冲突允许不同对象哈希相同；反过来 equals 为 true 则哈希必须相同。</li></ul>' },
      { h: '易错点', html: '<p>用 <code>==</code> 比较两个 <code>new String("a")</code> 会得到 false，用 equals 得到 true——这是最经典的现场翻车点。</p>' }
    ],
    sourceHints: [
      { title: '【最新】java面试题-基础篇（腾讯云）', url: 'https://cloud.tencent.com.cn/developer/article/2539041', note: '== 与 equals 区别逐字稿' },
      { title: 'Java 核心高频考点（CSDN）', url: 'https://blog.csdn.net/lixiongliang/article/details/160088927', note: '基础必问题' },
      { title: 'Java 最全八股文速通（GitCode）', url: 'https://gitcode.csdn.net/69c4d28c0a2f6a37c59abd84.html', note: '== vs equals 对比表' }
    ],
    refs: [
      { title: 'Object (Java Platform SE 8) - equals/hashCode', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html', supports: 'Object.equals 默认等价于 x == y；equals 五大契约；重写 equals 时必须重写 hashCode' },
      { title: 'JLS 8 §4.3.1 Objects', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-4.html#jls-4.3.1', supports: '引用相等运算符 == 与对象状态共享语义' }
    ]
  },
  {
    id: 'java-object-methods-and-copy',
    title: 'Object 类有哪些常用方法？clone() 是浅拷贝还是深拷贝？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:32',
    read: 6,
    hot: false,
    tags: ['Object', 'clone', '深浅拷贝'],
    summary: 'Object 提供 getClass、hashCode、equals、clone、toString、wait/notify/notifyAll、finalize；JDK 的 clone() 默认是浅拷贝，深拷贝要自己复制引用字段。',
    sections: [
      { h: '30 秒速答', html: '<p>常用方法：<code>getClass()</code>、<code>hashCode()</code>、<code>equals()</code>、<code>clone()</code>、<code>toString()</code>、<code>wait()</code>/<code>notify()</code>/<code>notifyAll()</code>、<code>finalize()</code>。JLS 对 Object 方法的归纳里也包含这些。<strong>Object.clone() 是浅拷贝</strong>：它逐字段复制，引用字段复制的是引用，不复制引用指向的对象。</p>' },
      { h: '展开', html: '<p>JDK 17 的 Object Javadoc 写得很明白：clone 用字段内容逐字段初始化新对象，as if by assignment; the contents of the fields are not themselves cloned，因此 performs a "shallow copy", not a "deep copy"。想要深拷贝，必须重写 clone：先 <code>super.clone()</code>，再把内部可变对象也复制一份并替换引用。不实现 <code>Cloneable</code> 时调用 <code>clone()</code> 会抛 <code>CloneNotSupportedException</code>。</p>' },
      { h: '场景与取舍', html: '<ul><li>需要独立副本、对象内部全是不可变字段 → 默认 clone 就够；</li><li>内部有可变对象/集合 → 必须深拷贝，或改用复制构造器、序列化、JSON 往返；</li><li>释放资源 → 实现 <code>AutoCloseable</code>，别依赖 finalize（Java 9 起已废弃）。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>toString 默认输出什么？</strong> <code>类名@hashCode 的十六进制</code>，官方建议所有子类重写。</li><li><strong>wait/notify 为什么在 Object 里？</strong> 因为锁属于对象监视器，不在 Thread 里。</li><li><strong>finalize 还能用吗？</strong> 不能依赖，Java 9 起废弃且调用时机不确定。</li></ul>' },
      { h: '易错点', html: '<p>说「clone 是深拷贝」是错的；另外 Object 本身没有实现 Cloneable，直接对 Object 调 clone 会在运行时抛异常。</p>' }
    ],
    sourceHints: [
      { title: 'Java 最全八股文速通（GitCode）', url: 'https://gitcode.csdn.net/69c4d28c0a2f6a37c59abd84.html', note: 'Object 类常见方法清单' },
      { title: 'Java 面试核心合集：BigDecimal、缓存池、多态、反射全解析', url: 'https://devpress.csdn.net/awstech/6a46552e10ee7a33f2864a0a.html', note: '深拷贝浅拷贝追问' },
      { title: 'Java 岗面试真题汇总（编程宝典）', url: 'https://www.bianchengbaodian.com/zh-Hant/article/2fa3e41f85ad61c37c5d28ca90c0658f.html', note: '深浅拷贝列为高频题' }
    ],
    refs: [
      { title: 'JLS 8 §4.3.2 The Class Object', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-4.html#jls-4.3.2', supports: 'Object 方法清单及各自用途' },
      { title: 'Object (Java SE 17 & JDK 17) - clone()', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/Object.html', supports: 'clone 默认是浅拷贝、需实现 Cloneable、finalize 自 Java 9 废弃' },
      { title: 'Object (Java Platform SE 8) - toString()', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html', supports: 'toString 默认格式为 类名@哈希码十六进制' }
    ]
  },
  {
    id: 'java-string-builders',
    title: 'String、StringBuilder、StringBuffer 有什么区别？怎么选型？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:33',
    read: 5,
    hot: true,
    tags: ['String', 'StringBuilder', 'StringBuffer'],
    summary: 'String 不可变；StringBuilder 可变且不加锁，单线程拼接首选；StringBuffer 可变且方法必要处同步，多线程共享缓冲区时用。',
    sections: [
      { h: '30 秒速答', html: '<p><code>String</code> 不可变，每次拼接都产生新对象；<code>StringBuilder</code> 可变、<strong>不保证同步</strong>，单线程大量拼接首选；<code>StringBuffer</code> 可变、方法在必要处同步，多线程共享同一个缓冲区时用。官方 Javadoc 还说明：字符串拼接 <code>+</code> 在底层就是通过 StringBuilder/StringBuffer 的 append 实现的。</p>' },
      { h: '展开', html: '<p>StringBuilder 的类描述是 a mutable sequence of characters… with no guarantee of synchronization，定位单线程下替代 StringBuffer。StringBuffer 的描述是 a thread-safe, mutable sequence of characters，方法在必要处 synchronized，保证每个实例上的操作按各线程调用的串行顺序发生。</p>' },
      { h: '场景与取舍', html: '<ul><li>字符串常量、少量拼接 → String；</li><li>循环里拼接、SQL 拼装 → StringBuilder，最好预估容量减少扩容；</li><li>多线程共享同一个可变缓冲区 → StringBuffer；但更常见的是各线程各自持有 StringBuilder。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>为什么循环里别用 +？</strong> 虽然编译器会用 StringBuilder 优化，但每次循环体都可能新建 StringBuilder 并 toString，产生大量临时对象；显式用一个 StringBuilder 更稳。</li><li><strong>String 线程安全吗？</strong> 不可变对象天然线程安全，但 <code>s = s + "x"</code> 改的是引用指向，仍需自己保证可见性。</li></ul>' },
      { h: '易错点', html: '<p>别把「StringBuffer 每个方法都无条件 synchronized」当成规范原话，官方措辞是 synchronized where necessary。</p>' }
    ],
    sourceHints: [
      { title: 'Java 字符串三剑客（腾讯云）', url: 'https://cloud.tencent.com/developer/article/2615463', note: '三者对比与选型' },
      { title: '面试鸭：String、StringBuffer、StringBuilder 区别', url: 'https://www.mianshiya.com/history/1998279050262523905/question/1780933294519513089', note: '高频第 423 题' },
      { title: 'String 全套高频面试题（CSDN DevPress）', url: 'https://devpress.csdn.net/awstech/6a46543510ee7a33f28647b1.html', note: '三剑客对比表' }
    ],
    refs: [
      { title: 'String (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/String.html', supports: 'String 不可变且可共享；+ 拼接通过 StringBuilder/StringBuffer 的 append 实现' },
      { title: 'StringBuilder (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/StringBuilder.html', supports: '可变字符序列、不保证同步、单线程替代 StringBuffer' },
      { title: 'StringBuffer (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/StringBuffer.html', supports: '线程安全可变字符序列、方法在必要处同步' }
    ]
  },
  {
    id: 'java-string-immutable',
    title: 'String 为什么不可变？不可变有什么好处？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:34',
    read: 5,
    hot: true,
    tags: ['String', '不可变', '常量池'],
    summary: 'String 的值创建后不能改变。不可变让字符串常量池可以共享同一实例、让哈希值稳定适合做 Map key，也让对象天然线程安全。',
    sections: [
      { h: '30 秒速答', html: '<p>官方定义：Strings are constant; their values cannot be changed after they are created. Because String objects are immutable they can be shared。好处有三：常量池能复用同一份内容、哈希值稳定适合当 HashMap 的 key、对象天然线程安全。底层用私有 final 数组且不暴露修改方法，是实现层面的做法。</p>' },
      { h: '为什么这么设计', html: '<p>如果字符串可变，多个引用共享同一实例时，一处修改会波及所有引用，常量池和哈希缓存都会失效。不可变把「共享」变得安全，这是字符串能被大量用作 key、参数、配置项的前提。所谓「修改字符串」其实是新建对象并让引用改指向。</p>' },
      { h: '场景与取舍', html: '<p>需要频繁修改内容就用 StringBuilder/StringBuffer，别用 String 在循环里反复拼接；需要大量重复字符串且关注内存时，可以考虑 <code>intern()</code>，但要了解它对常量池的影响。</p>' },
      { h: '高频追问', html: '<ul><li><strong>final 数组还能改内容吗？</strong> 能，final 只保证引用不改指向；String 的不可变靠 private final 数组 + 不暴露修改方法共同保证。</li><li><strong>反射能改 String 吗？</strong> 理论上可以改内部数组，这是反射破坏封装的例子，不要在生产代码里做。</li><li><strong>String 能被继承吗？</strong> 不能，String 是 final 类。</li></ul>' },
      { h: '易错点', html: '<p>「String 不可变所以 <code>s += "a"</code> 修改了原对象」是错的：原对象没变，只是 s 指向了新对象。</p>' }
    ],
    sourceHints: [
      { title: 'String 全套高频面试题（CSDN DevPress）', url: 'https://devpress.csdn.net/awstech/6a46543510ee7a33f28647b1.html', note: 'String 不可变原因与好处' },
      { title: '面试鸭：String 三剑客区别', url: 'https://www.mianshiya.com/history/1998279050262523905/question/1780933294519513089', note: '含不可变设计原因追问' },
      { title: 'Java 字符串处理（阿里云）', url: 'https://developer.aliyun.com/article/1678922', note: '面试高频问题：String 为什么不可变' }
    ],
    refs: [
      { title: 'String (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/String.html', supports: 'String 不可变、可共享、拼接实现' },
      { title: 'JLS 8 §3.10.5 String Literals / §4.3.3', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-3.html#jls-3.10.5', supports: 'String 对象的值恒定、字面量 interned' }
    ]
  },
  {
    id: 'java-string-pool-intern',
    title: '字符串常量池是什么？intern() 有什么用？JDK 7 之后常量池放在哪？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:35',
    read: 6,
    hot: false,
    tags: ['常量池', 'intern', 'String'],
    summary: '字面量和常量表达式产生的字符串会被 intern，共享同一实例；intern() 能把运行期字符串纳入池。JDK 7 起 HotSpot 把 interned 字符串从永久代移到堆。',
    sections: [
      { h: '30 秒速答', html: '<p>字符串常量池是给字符串字面量用的共享存储。<strong>JLS 规定：字面量总是指向同一个 String 实例</strong>，因为字面量和常量表达式的结果会被 intern。运行期拼接出来的字符串是新对象，调用 <code>intern()</code> 后可得到池中内容相同的那个实例。JDK 7 起 HotSpot 把 interned 字符串从永久代移到普通 Java 堆。</p>' },
      { h: '展开', html: '<p>JLS 3.10.5 的例子给出结论：<code>"Hel"+"lo"</code> 是常量表达式，编译期就算好、与字面量同一实例；<code>"Hel"+lo</code>（lo 是变量）运行期生成新对象，与字面量 <code>==</code> 为 false；对结果调用 <code>intern()</code> 后又变回 true。JDK 7 的官方变更说明：interned strings are no longer allocated in the permanent generation… instead allocated in the main part of the Java heap。</p>' },
      { h: '场景与取舍', html: '<p>大量重复且内容稳定的字符串（如从 IO 读入的枚举值、城市名）可考虑 intern 省内存；但池中的字符串会长期存活，滥用反而增加 GC 压力和实现差异。日常代码优先用 equals 比内容，不要依赖 == 和池的行为。</p>' },
      { h: '高频追问', html: '<ul><li><strong>new String("abc") 创建几个对象？</strong> 常量池没有 "abc" 时，字面量入池一个、new 在堆上新建一个；池中已有时通常只新建一个。</li><li><strong>运行时拼接的字符串等于字面量吗？</strong> 内容 equals 为 true，== 为 false，除非 intern。</li></ul>' },
      { h: '易错点', html: '<p>「常量池在方法区/永久代」是 JDK 6 及以前的说法；JDK 7 起 HotSpot 已移到堆，JDK 8 永久代被元空间取代。答题要带版本。</p>' }
    ],
    sourceHints: [
      { title: 'String 全套高频面试题（CSDN DevPress）', url: 'https://devpress.csdn.net/awstech/6a46543510ee7a33f28647b1.html', note: '常量池工作原理与 intern 作用' },
      { title: '面试鸭：String 三剑客', url: 'https://www.mianshiya.com/history/1998279050262523905/question/1780933294519513089', note: '常量池与 String 不可变' },
      { title: 'Java 字符串处理（阿里云）', url: 'https://developer.aliyun.com/article/1678922', note: '常量池复用作为选型理由' }
    ],
    refs: [
      { title: 'JLS 8 §3.10.5 String Literals', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-3.html#jls-3.10.5', supports: '字面量 interned、共享同一实例、运行期拼接是新对象、intern 结果' },
      { title: 'Java Virtual Machine Enhancements in JDK 7', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/vm/enhancements-7.html', supports: 'JDK 7 起 interned 字符串从永久代移到主堆' }
    ]
  },
  {
    id: 'java-wrapper-cache',
    title: '基本类型和包装类有什么区别？自动装箱/拆箱底层是什么？Integer 缓存池为什么是 -128~127？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:36',
    read: 6,
    hot: true,
    tags: ['包装类', '装箱', 'Integer 缓存'],
    summary: '基本类型存值、包装类是对象；装箱走 valueOf、拆箱走 xxxValue()。Integer.valueOf 保证缓存 -128~127，范围外可能新建对象，因此包装类比值一律用 equals。',
    sections: [
      { h: '30 秒速答', html: '<p>基本类型直接存值、不能为 null；包装类是引用类型、可以为 null，能放进集合。自动装箱由编译器改写成 <code>Integer.valueOf(x)</code>，拆箱改写成 <code>x.intValue()</code>。<code>valueOf</code> 的 Javadoc 保证缓存 -128~127（含端点），<strong>范围外「可能」也缓存</strong>，所以不能靠 == 比包装类的值。</p>' },
      { h: '展开', html: '<p>官方原文：This method will always cache values in the range -128 to 127, inclusive, and may cache other values outside of this range。这正是 <code>Integer a=127,b=127; a==b</code> 为 true、<code>128</code> 时通常为 false 的原因。另外 <code>new Integer(127)</code> 不走缓存，永远是新对象。不要假设其他包装类的缓存行为与 Integer 相同，一律以各自 Javadoc 为准。</p>' },
      { h: '场景与取舍', html: '<p>局部变量、循环计数用基本类型，开销小；POJO 字段、集合元素、需要表达「无值」时用包装类。拆箱遇到 null 会 NPE，尤其三元表达式里混用基本类型和包装类时会隐式拆箱——这是线上常见事故点。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么要有包装类？</strong> 泛型和集合不支持基本类型作为类型参数；包装类还能表达 null。</li><li><strong>parseInt 和 valueOf 区别？</strong> parseInt 返回 int，valueOf 返回 Integer 并可能走缓存。</li><li><strong>缓存范围能改吗？</strong> HotSpot 提供 JVM 参数扩展缓存上限，但这是实现细节，不是语言规范，不要当规范背。</li></ul>' },
      { h: '易错点', html: '<p>「超出 127 一定是新对象」并不严谨，官方措辞是 may cache other values。答题时说「保证缓存 -128~127，范围外不保证复用」最安全。</p>' }
    ],
    sourceHints: [
      { title: '基本类型、包装类与自动装箱的底层陷阱（腾讯云）', url: 'https://cloud.tencent.com.cn/developer/article/2615470', note: '缓存池与 == 陷阱' },
      { title: '基本数据类型与包装类区别及缓存机制（CSDN DevPress）', url: 'https://devpress.csdn.net/v1/article/detail/158348717', note: '各包装类缓存范围与选型' },
      { title: '包装类与自动装箱：Integer 缓存池的坑（阿里云）', url: 'https://developer.aliyun.com/article/1768677', note: 'null 拆箱与三元表达式隐式拆箱' }
    ],
    refs: [
      { title: 'Integer (Java Platform SE 8) - valueOf(int)', url: 'https://docs.oracle.com/javase/8/docs/api/java/lang/Integer.html', supports: 'valueOf 保证缓存 -128~127、范围外可能缓存' },
      { title: 'JLS 8 §4.3.1 Objects', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-4.html#jls-4.3.1', supports: '装箱转换可隐式创建包装类对象' }
    ]
  },
  {
    id: 'java-jdk-jre-jvm',
    title: 'JDK、JRE、JVM 有什么区别和联系？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:37',
    read: 4,
    hot: false,
    tags: ['JDK', 'JRE', 'JVM'],
    summary: 'JVM 执行字节码；JRE = JVM + 运行所需类库；JDK = JRE + 编译器等开发工具。三者是包含关系。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>JVM</strong> 是执行字节码的抽象计算机，跨平台的核心；<strong>JRE</strong> 提供运行 applet/应用所需的类库、JVM 和其他组件；<strong>JDK</strong> 包含 JRE 再加编译器、调试器等开发工具。关系：<code>JDK ⊃ JRE ⊃ JVM</code>。只运行程序装 JRE，开发和编译装 JDK。</p>' },
      { h: '展开', html: '<p>Oracle 的 Java SE 8 Platform Overview 原文：The JRE provides the libraries, Java virtual machine, and other components necessary to run…；The JDK includes the JRE plus command-line development tools such as compilers and debuggers。Java 教程补充了编译链路：<code>.java</code> 经 javac 编译为 <code>.class</code>，里面是字节码而非本地机器码，由 java 启动器创建 JVM 实例来执行。</p>' },
      { h: '场景与取舍', html: '<p>现代 JDK 发行版通常不再单独提供 JRE 安装包，但概念层次仍然成立。面试回答时先把三者关系讲清，再补「一次编译、到处运行」的本质：同一份字节码由各平台各自的 JVM 执行。</p>' },
      { h: '高频追问', html: '<ul><li><strong>跨平台的是源码还是字节码？</strong> 字节码。源码编译出的 .class 在各平台 JVM 上运行。</li><li><strong>JVM 只属于 Java 语言吗？</strong> 不是，JVM 运行的是字节码，其他语言（Kotlin、Scala）也能编译成字节码在 JVM 上跑。</li></ul>' },
      { h: '易错点', html: '<p>别把 JRE 说成「只是 JVM」——官方定义里它还包括类库和运行所需组件；也别把 JDK 说成只多了 javac。</p>' }
    ],
    sourceHints: [
      { title: '【最新】java面试题-基础篇（腾讯云）', url: 'https://cloud.tencent.com.cn/developer/article/2539041', note: 'JDK/JRE/JVM 区别逐字稿' },
      { title: 'Java 核心高频考点（CSDN）', url: 'https://blog.csdn.net/lixiongliang/article/details/160088927', note: '三者包含关系' },
      { title: 'Java Interview Questions（GitHub 面经题集）', url: 'https://github.com/Irish-Joseph/Interview_Cracker/blob/main/interview-prep/languages/java.md', note: '同名题出现' }
    ],
    refs: [
      { title: 'Java SE 8 Platform Overview - JRE and JDK', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/index.html', supports: 'JRE 与 JDK 官方定义及包含关系' },
      { title: 'About the Java Technology - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/getStarted/intro/definition.html', supports: '源文件经 javac 编译为含字节码的 .class，由 JVM 执行' }
    ]
  },
  {
    id: 'java-error-vs-exception',
    title: 'Error 和 Exception 区别是什么？受检异常和非受检异常怎么区分？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:38',
    read: 5,
    hot: true,
    tags: ['异常', 'Error', 'Exception', '受检异常'],
    summary: 'Throwable 下分 Error 和 Exception；JLS 把 RuntimeException 及其子类和 Error 及其子类归为 unchecked，其余异常类是 checked，受检异常必须声明或捕获。',
    sections: [
      { h: '30 秒速答', html: '<p>两者都继承 <code>Throwable</code>。<strong>Exception</strong> 是普通程序可能希望恢复的异常；<strong>Error</strong> 是普通程序通常不期望恢复的严重问题，如 <code>OutOfMemoryError</code>。JLS 的定义更精确：<strong>unchecked = RuntimeException 及其子类 + Error 及其子类</strong>；<strong>checked = 除 unchecked 之外的所有异常类</strong>。受检异常必须由方法/构造器用 throws 声明或捕获，否则编译不过。</p>' },
      { h: '为什么这么设计', html: '<p>JLS 解释了为什么运行时异常和 Error 豁免编译期检查：Error 可能在程序很多位置发生且难以恢复，声明它只会让代码冗长；运行时异常即使编译器也难以证明不会发生，强制声明只会添麻烦。代码里 <code>catch (Exception e)</code> 正好能捕获所有「可恢复异常」而不会误吞 Error，这是 Error 单独作为 Throwable 子类的设计目的。</p>' },
      { h: '场景与取舍', html: '<ul><li>外部可预期的可恢复失败（文件不存在、SQL 异常）→ 受检异常，强制调用方处理；</li><li>程序缺陷（空指针、下标越界）→ 用非受检异常让它尽早暴露，不要写空 catch 吞掉；</li><li>系统级故障 → Error，通常不捕获。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>自定义异常选哪个？</strong> 希望调用方必须处理就继承 Exception；表示编程错误就继承 RuntimeException。</li><li><strong>catch(Exception) 能抓到 OOM 吗？</strong> 不能，OOM 是 Error，不在 Exception 分支。</li><li><strong>受检异常一定好吗？</strong> 它在强制处理的同时也会把实现细节泄漏到方法签名，这是语言设计长期争论点。</li></ul>' },
      { h: '易错点', html: '<p>别把「运行时异常」说成「不受检异常的全部」——Error 也是 unchecked。反过来，「非受检 = RuntimeException」也是错的。</p>' }
    ],
    sourceHints: [
      { title: 'Java 高频面试之异常篇（腾讯云）', url: 'https://cloud.tencent.com/developer/article/2407279', note: 'Error/Exception、受检/非受检区别' },
      { title: 'Java 异常处理常见面试题怎么高效回答（php中文网）', url: 'https://m.php.cn/faq/3342588.html', note: '异常分类与设计意图' },
      { title: 'Java 异常面试题整理大全（腾讯云）', url: 'https://cloud.tencent.com/developer/article/2301844', note: '异常分类基础题' }
    ],
    refs: [
      { title: 'JLS 8 §11.1.1 The Kinds of Exceptions', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-11.html#jls-11.1.1', supports: 'Throwable/Exception/Error/RuntimeException 分类与 checked/unchecked 的精确定义' },
      { title: 'JLS 8 §11.2 Compile-Time Checking of Exceptions', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-11.html#jls-11.2', supports: '受检异常必须由 throws 声明或捕获、unchecked 豁免编译检查的理由' }
    ]
  },
  {
    id: 'java-finally-return',
    title: 'finally 一定会执行吗？try/catch/finally 里有 return 会怎样？throw 和 throws 区别？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:39',
    read: 6,
    hot: true,
    tags: ['finally', 'return', 'throw', 'throws'],
    summary: 'finally 在 try 退出时总会执行，但 JVM 在 try/catch 执行期间退出时不执行；finally 里的 return 会覆盖 try/catch 的返回值。throw 是抛出动作，throws 是方法签名上的声明。',
    sections: [
      { h: '30 秒速答', html: '<p>官方教程：<code>finally</code> block always executes when the try block exits，且允许清理代码不被 <code>return</code>/<code>continue</code>/<code>break</code> 绕过；<strong>但如果 JVM 在 try/catch 执行期间退出，finally 可能不执行</strong>。try 里 return 时，先暂存返回值、执行 finally、再返回；如果 finally 自己也有 return，就会覆盖原返回值（并且可能吞掉异常）。<code>throw</code> 是抛出一个异常对象的动作；<code>throws</code> 是方法声明上列出可能抛出的异常类型。</p>' },
      { h: '展开', html: '<p>用 JLS 术语说：return 和 throw 都会让语句「abrupt completion」，finally 在控制转移出去之前执行；如果 finally 自己 abrupt completion，就会取代原来的原因。因此<strong>不要在 finally 里写 return</strong>——这是把示例题做对、把代码写坏的典型写法。</p>' },
      { h: '场景与取舍', html: '<p>释放流、连接、锁这类资源，优先用 try-with-resources，它比手写 finally 更简洁且能保留原始异常（抑制异常机制）。只有确实需要「无论成功失败都必须执行」的非资源逻辑时才用 finally。</p>' },
      { h: '高频追问', html: '<ul><li><strong>try 和 finally 都有 return，返回哪个？</strong> finally 的。</li><li><strong>finally 里改局部变量能改变已暂存的返回值吗？</strong> 基本类型不能；返回引用时改对象字段仍可见。</li><li><strong>throw 后面能跟 Throwable 的子类吗？</strong> 能；throws 后面跟的是异常类名，多个用逗号分隔。</li></ul>' },
      { h: '易错点', html: '<p>「finally 绝对一定执行」是错的，JVM 退出是官方明确列出的例外。另一个坑是 finally 里的 return 会吞掉 try 中抛出的异常。</p>' }
    ],
    sourceHints: [
      { title: 'Java 高频面试之异常篇（腾讯云）', url: 'https://cloud.tencent.com/developer/article/2407279', note: 'finally 与 return 的经典代码题' },
      { title: 'Java 异常处理常见面试题怎么高效回答（php中文网）', url: 'https://m.php.cn/faq/3342588.html', note: 'try/catch/finally return 行为' },
      { title: 'Java 异常面试题整理大全（腾讯云）', url: 'https://cloud.tencent.com/developer/article/2301844', note: '含返回值例题' }
    ],
    refs: [
      { title: 'The finally Block - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/essential/exceptions/finally.html', supports: 'finally 在 try 退出时执行、可被 return/continue/break 绕不过、JVM 退出时不保证执行' },
      { title: 'JLS 8 §14.20.2 Execution of try-finally', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-14.html#jls-14.20.2', supports: 'return/throw 导致 abrupt completion 时 finally 仍执行，finally 自身 abrupt 会取代原控制转移' },
      { title: 'JLS 8 §11.2 Compile-Time Checking of Exceptions', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-11.html#jls-11.2', supports: 'throws 子句是方法实现者与使用者的契约；throw 语句主动抛异常' }
    ]
  },
  {
    id: 'java-catch-order',
    title: 'catch 多个异常的顺序有什么要求？为什么不建议用异常做流程控制？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:40',
    read: 5,
    hot: false,
    tags: ['异常', 'catch', '多异常捕获'],
    summary: '子类异常必须写在父类前面，否则后续分支永远不可达、编译报错；Java 7 起可以一个 catch 用 | 捕获多种类型，此时参数隐式 final。',
    sections: [
      { h: '30 秒速答', html: '<p>规则只有一条：<strong>先捕获子类，再捕获父类</strong>。JLS 明确规定，如果某个 catch 能捕获的异常，前面的 catch 已经能捕获它或它的父类，就报编译错误。这样能避免写出永远执行不到的分支。Java 7 起支持 <code>catch (IOException | SQLException e)</code>，这种多异常捕获里的 e 是隐式 final。</p>' },
      { h: '展开', html: '<p>官方教程：运行时会在调用栈里找第一个 ExceptionType 与抛出对象匹配的处理器，匹配标准是「抛出的对象能合法赋值给 catch 参数类型」。所以 <code>catch (Exception e)</code> 放前面，后面任何 <code>catch (IOException e)</code> 都会被它截胡。JLS 还补充：编译器被鼓励在「子类异常已被前面分支覆盖」时给出警告。</p>' },
      { h: '场景与取舍', html: '<p>不同异常需要不同恢复动作时，按子类到父类逐个 capture；多个异常恢复逻辑完全相同时用 multi-catch 减少重复，避免图省事写 <code>catch (Exception e) {}</code> 空块——那等于把 bug 藏起来。异常应该出现在真正的异常路径，不能用「抛异常再捕获」代替正常的 if/return 流程。</p>' },
      { h: '高频追问', html: '<ul><li><strong>catch 能写 finally 吗？</strong> try 后至少要接 catch 或 finally 之一，二者也可以同时写。</li><li><strong>multi-catch 里的 e 能重新赋值吗？</strong> 不能，隐式 final。</li><li><strong>能捕获 Throwable 吗？</strong> 语法上能，但会连 Error 一起吞掉，通常不这么做。</li></ul>' },
      { h: '易错点', html: '<p>别把 catch 顺序和异常类的继承层次搞反：越具体的越靠前。写反了编译器直接拦下，属于必须记住的硬规则。</p>' }
    ],
    sourceHints: [
      { title: 'Java 异常层次结构详解（今日头条）', url: 'https://www.toutiao.com/article/7696145707144675859/', note: 'catch 多异常顺序作为高频追问' },
      { title: 'Java 异常面试题整理大全（腾讯云）', url: 'https://cloud.tencent.com/developer/article/2301844', note: '异常体系与处理实践' },
      { title: 'Java 异常处理常见面试题（php中文网）', url: 'https://m.php.cn/faq/3342588.html', note: '避免吞异常、避免异常控制流程' }
    ],
    refs: [
      { title: 'JLS 8 §11.2.3 Exception Checking', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-11.html#jls-11.2.3', supports: '前面的 catch 已能捕获 E1 或其父类时，后面的 catch 编译报错' },
      { title: 'The catch Blocks - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/essential/exceptions/catch.html', supports: '运行时选第一个类型匹配的处理器、multi-catch 语法与参数隐式 final' }
    ]
  },
  {
    id: 'java-type-erasure',
    title: '什么是泛型擦除？为什么 List<String> 和 List<Integer> 运行期是同一个类？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:41',
    read: 6,
    hot: true,
    tags: ['泛型', '类型擦除', '桥接方法'],
    summary: '泛型只在编译期做类型检查；编译后类型参数被替换为上界或 Object，必要时插入强制转换并生成桥接方法，所以字节码里不存在 List<String> 这种新类。',
    sections: [
      { h: '30 秒速答', html: '<p>Java 泛型是编译期特性。编译器做三件事：把类型参数替换成上界或 <code>Object</code>、必要时插入强制类型转换、生成桥接方法保持多态。因此 <code>List&lt;String&gt;</code> 和 <code>List&lt;Integer&gt;</code> 运行期都是 <code>ArrayList</code> 那一个类，官方教程的说法是 no new classes are created for parameterized types。</p>' },
      { h: '为什么这么设计', html: '<p>JLS 把动机说得很清楚：泛型必须与泛型出现前的代码迁移兼容（migration compatibility），代价是运行时无法完整保留泛型类型信息。所以 <code>ArrayList&lt;String&gt;</code> 与 <code>ArrayList&lt;Integer&gt;</code> 的 Class 对象相同；<code>obj instanceof List&lt;String&gt;</code> 无法编译；不能用基本类型做类型参数；擦除后签名相同的方法不能重载。</p>' },
      { h: '场景与取舍', html: '<p>泛型.value 在于「编译期类型安全 + 免强转 + 代码复用」。需要运行期拿到真实泛型参数时，用反射中的 <code>ParameterizedType</code> 读取字段/方法签名上的泛型信息——注意只有被写进签名的信息才保留，局部变量里的泛型信息拿不到。</p>' },
      { h: '高频追问', html: '<ul><li><strong>擦除规则？</strong> 无界 → Object；有界 → 上界（JLS：类型变量的擦除是其最左边界的擦除）。</li><li><strong>什么是桥接方法？</strong> 编译器生成的合成方法，用来在泛型父类/接口擦除后仍保持重写关系。</li><li><strong>C# 泛型一样吗？</strong> 不一样，C# 的泛型是具体化的，运行期知道类型实参。</li></ul>' },
      { h: '易错点', html: '<p>说「泛型在运行时完全不存在」过头了：类、字段、方法签名上的泛型信息会写进字节码元数据，可以被反射读到；只是<strong>类型参数本身被擦除、不生成新类</strong>。</p>' }
    ],
    sourceHints: [
      { title: '泛型、反射、注解复习笔记（CSDN DevPress）', url: 'https://devpress.csdn.net/v1/article/detail/161624802', note: '泛型擦除面试必问' },
      { title: 'Java 高级特性高频面试题 30 道（CSDN）', url: 'https://blog.csdn.net/gaochufukanyongren/article/details/161322864', note: '泛型如何实现与类型擦除' },
      { title: 'Java Interview Questions（GitHub 面经题集）', url: 'https://github.com/Irish-Joseph/Interview_Cracker/blob/main/interview-prep/languages/java.md', note: 'List<String> 与 List<Integer> 同 Class 例题' }
    ],
    refs: [
      { title: 'Type Erasure - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/generics/erasure.html', supports: '擦除三件事、无界替换为 Object、插入 cast、桥接方法、不生成新类' },
      { title: 'JLS 8 §4.6 Type Erasure / §4.7 Reifiable Types', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-4.html#jls-4.6', supports: '擦除映射规则、方法签名擦除、为何不是所有类型都可具体化' }
    ]
  },
  {
    id: 'java-wildcard-pecs',
    title: '? extends T 和 ? super T 有什么区别？PECS 原则是什么？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:42',
    read: 6,
    hot: false,
    tags: ['泛型', '通配符', 'PECS'],
    summary: 'PECS：Producer Extends、Consumer Super——只从中读数据用 ? extends T，只往里写数据用 ? super T，既读又写就别用通配符。',
    sections: [
      { h: '30 秒速答', html: '<p>官方通配符准则：把变量当作「in」（向外提供数据）时用上界 <code>? extends T</code>；当作「out」（接收数据）时用下界 <code>? super T</code>；既能访问 Object 上的方法就用无界 <code>?</code>；既读又写就别用通配符。口诀 <strong>PECS</strong>：Producer Extends，Consumer Super。</p>' },
      { h: '为什么', html: '<p><code>List&lt;? extends Number&gt;</code> 可能是 <code>List&lt;Integer&gt;</code>，你只能安全地<strong>读</strong>出 Number（往下写无法保证类型安全，除 null 外不能 add）。<code>List&lt;? super Integer&gt;</code> 可能是 <code>List&lt;Number&gt;</code> 或 <code>List&lt;Object&gt;</code>，你可以安全地把 Integer <strong>写</strong>进去，但读出来只能当 Object。这就是 copy 方法典型签名 <code>copy(List&lt;? super T&gt; dest, List&lt;? extends T&gt; src)</code> 的来源。</p>' },
      { h: '场景与取舍', html: '<p>方法只遍历集合做统计 → 参数用 <code>? extends T</code>；方法只往集合里塞元素 → <code>? super T</code>；要读又要写 → 用确定的 <code>List&lt;T&gt;</code>。官方还建议不要把通配符用作返回类型，那会把处理通配符的负担甩给调用方。</p>' },
      { h: '高频追问', html: '<ul><li><strong>? extends 就完全只读吗？</strong> 不严格。官方指出仍可 add(null)、clear()、通过 iterator 调用 remove，只是不能存入具体元素。</li><li><strong>? 和 ? extends Object 一样吗？</strong> JLS 规定两者等价。</li></ul>' },
      { h: '易错点', html: '<p>把 extends 理解成「可以往里加子类」是反的：extends 界让读取安全，super 界让写入安全。记口诀时一定要连同 Producer/Consumer 的语义一起记。</p>' }
    ],
    sourceHints: [
      { title: 'Java 高级特性高频面试题 30 道（CSDN）', url: 'https://blog.csdn.net/gaochufukanyongren/article/details/161322864', note: '通配符区别与 PECS 原则' },
      { title: '面试进阶：泛型反射设计模式 10 道题（微信公众号）', url: 'http://mp.weixin.qq.com/s?__biz=MzY5MDMyMTMyNg==&mid=2247483751&idx=1&sn=a35e2927b609ad46c8d11d03b85e72f6', note: 'PECS 核心口诀题' },
      { title: '泛型、反射、注解复习笔记（CSDN AI编程社区）', url: 'https://aicoding.csdn.net/6a5df36a10ee7a33f28f88d7.html', note: 'PECS 原则列为必背' }
    ],
    refs: [
      { title: 'Guidelines for Wildcard Use - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/generics/wildcardGuidelines.html', supports: 'in→extends、out→super、既读又写不用通配符、? extends 并非严格只读' },
      { title: 'JLS 8 §4.5.1 Type Arguments of Parameterized Types', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-4.html#jls-4.5.1', supports: '通配符语法与 ? extends Object 等价于无界通配符' }
    ]
  },
  {
    id: 'java-reflection',
    title: '反射的原理是什么？获取 Class 对象有几种方式？反射为什么慢？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:43',
    read: 6,
    hot: false,
    tags: ['反射', 'Class', '框架'],
    summary: '反射让程序在运行期检查并修改自身行为，入口是 Class 对象；常用获取方式有三种。慢的原因是类型动态解析导致部分 JVM 优化无法进行。',
    sections: [
      { h: '30 秒速答', html: '<p>反射是「程序在运行期检查/修改自身行为」的能力，入口是 <code>Class</code> 对象，通过它能拿到构造器、字段、方法并动态调用。获取 Class 三种方式：<code>Class.forName("全限定名")</code>、<code>类名.class</code>、<code>对象.getClass()</code>。官方列出的缺点：性能开销（动态解析使部分 JVM 优化无法进行）、安全限制、暴露内部实现。</p>' },
      { h: '展开', html: '<p>官方反射教程把用途归纳为扩展性（按全限定名创建对象）、类浏览器/IDE、调试器与测试工具。核心 API 是 <code>Class</code>、<code>Constructor</code>、<code>Field</code>、<code>Method</code>，字段/方法读写与调用分别走 get/set 和 invoke。<code>getDeclaredXxx</code> 拿到本类声明的所有成员（含 private，不含继承），访问私有成员需要 <code>setAccessible(true)</code>。</p>' },
      { h: '场景与取舍', html: '<p>Spring 的 Bean 创建与依赖注入、MyBatis 结果映射、JSON 序列化都建立在反射上：框架事先不知道业务类的具体类型。业务代码里能直接调用就别用反射；必须使用时应缓存 Class/Method/Field 对象，避免反复查找。</p>' },
      { h: '高频追问', html: '<ul><li><strong>反射为什么慢？</strong> 官方说法：involves types that are dynamically resolved, certain JVM optimizations can not be performed。</li><li><strong>反射破坏封装吗？</strong> 能访问 private 成员，官方把它列为 Exposure of Internals 缺点。</li><li><strong>Class 对象唯一吗？</strong> 同一个类由同一类加载器加载时 Class 对象唯一；不同类加载器加载的同名类不是同一个类型。</li></ul>' },
      { h: '易错点', html: '<p>别把反射和「注解」混为一谈：注解只是元数据，框架通常是用反射在运行时读取注解才产生行为。</p>' }
    ],
    sourceHints: [
      { title: '泛型、反射、注解复习笔记（CSDN DevPress）', url: 'https://devpress.csdn.net/v1/article/detail/161624802', note: '反射原理、优缺点与框架应用' },
      { title: 'Java 高级特性高频面试题 30 道（CSDN）', url: 'https://blog.csdn.net/gaochufukanyongren/article/details/161322864', note: '获取 Class 对象几种方式' },
      { title: 'Java 面试核心合集（CSDN DevPress）', url: 'https://devpress.csdn.net/awstech/6a46552e10ee7a33f2864a0a.html', note: '反射原理与性能追问' }
    ],
    refs: [
      { title: 'Trail: The Reflection API - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/reflect/index.html', supports: '反射用途、动态解析导致的性能开销、安全限制与暴露内部' },
      { title: 'Lessons: Classes - The Reflection API', url: 'https://docs.oracle.com/javase/tutorial/reflect/class/index.html', supports: '获取 Class 对象的方式与检查类成员' }
    ]
  },
  {
    id: 'java-annotation-essence',
    title: '注解的本质是什么？注解是怎么被解析的？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:44',
    read: 5,
    hot: false,
    tags: ['注解', '元数据', '反射'],
    summary: '注解是一种元数据，本身不直接影响代码运行；它由编译器、工具或运行时按保留策略读取——框架通常在运行时通过反射读取。',
    sections: [
      { h: '30 秒速答', html: '<p>官方定义：Annotations are a form of metadata, provide data about a program that is not part of the program itself. Annotations have no direct effect on the operation of the code they annotate。也就是说注解只是「贴在代码上的标签」，自身不改变行为；真正起作用的是读取它的那一方：编译器（查错、抑制警告）、编译/部署期工具（生成代码或配置）、运行期程序（通过反射读取）。</p>' },
      { h: '展开', html: '<p>按使用场景分三类：给编译器看的（如 <code>@Override</code>、<code>@SuppressWarnings</code>），给工具看的（编译期生成代码、XML），给运行时看的（如框架扫描 <code>@Component</code> 后注册 Bean）。运行时能读到注解的前提是它的保留策略允许——保留策略由注解自身声明决定。</p>' },
      { h: '场景与取舍', html: '<p>框架用注解把「配置」搬到代码旁，语义集中、改造成本低；代价是行为变得隐式，排查时得先知道哪个处理器在读它。业务代码里不要为了「看起来高级」滥用自定义注解。</p>' },
      { h: '高频追问', html: '<ul><li><strong>注解会改变程序行为吗？</strong> 直接不会；是处理器读它之后做了事。</li><li><strong>@Override 有什么用？</strong> 让编译器检查是否真的重写了父类/接口方法，写错签名直接报错。</li><li><strong>注解和反射什么关系？</strong> 运行时注解通常靠反射 API 读取（<code>getAnnotation</code> 等）。</li></ul>' },
      { h: '易错点', html: '<p>说「注解就是注释」是错的：注释会被编译器丢弃，注解作为元数据可按保留策略进入 class 文件甚至运行期。</p>' }
    ],
    sourceHints: [
      { title: '泛型、反射、注解复习笔记（CSDN DevPress）', url: 'https://devpress.csdn.net/v1/article/detail/161624802', note: '注解本质与解析方式作为进阶题' },
      { title: '泛型、反射、注解专属复习笔记（CSDN AI编程社区）', url: 'https://aicoding.csdn.net/6a5df36a10ee7a33f28f88d7.html', note: '注解怎么被解析追问' }
    ],
    refs: [
      { title: 'Lesson: Annotations - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/annotations/index.html', supports: '注解是元数据、不直接影响代码、三类使用场景' },
      { title: 'JLS 8 §9.6 Annotation Types', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-9.html#jls-9.6', supports: '注解类型声明语法' }
    ]
  },
  {
    id: 'java-lambda-vs-anonymous',
    title: 'Lambda 和匿名内部类有什么区别？函数式接口是什么？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:45',
    read: 5,
    hot: false,
    tags: ['Lambda', '函数式接口', 'Java 8'],
    summary: '函数式接口是只有一个抽象方法的接口；Lambda 是它的紧凑实例写法。匿名内部类可用于任意类/接口，Lambda 只能用于函数式接口。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>函数式接口</strong>：只有一个抽象方法的接口（可以有 default/static 方法），可用 <code>@FunctionalInterface</code> 标注。<strong>Lambda</strong> 是「把函数当参数传」的紧凑语法，只能落到函数式接口上。匿名内部类则可以实现任意接口或继承类，语法更重。官方教程给的理由很直接：接口只有一个方法时，匿名类看起来 too bulky and cumbersome。</p>' },
      { h: '展开', html: '<p>例子：<code>new CheckPerson() { public boolean test(Person p){...} }</code> 可写成 <code>(Person p) -&gt; ...</code>。JDK 在 <code>java.util.function</code> 提供了标准函数式接口：<code>Predicate&lt;T&gt;</code>（boolean test(T)）、<code>Consumer&lt;T&gt;</code>（void accept(T)）、<code>Function&lt;T,R&gt;</code>（R apply(T)）。</p>' },
      { h: '场景与取舍', html: '<p>只有一个抽象方法的回调场景（排序比较器、过滤条件、事件处理）用 Lambda，代码更短、意图更清楚；需要重写多个方法、需要自己的字段状态或要继承某个类时，用匿名内部类。</p>' },
      { h: '高频追问', html: '<ul><li><strong>Lambda 能替代所有匿名类吗？</strong> 不能，只能替代函数式接口的匿名实现。</li><li><strong>函数式接口里能有 default 方法吗？</strong> 能，default/static 方法不算抽象方法。</li><li><strong>Lambda 的 this 指向谁？</strong> Lambda 不引入新的作用域，内部 this 指向外围类实例；匿名内部类的 this 指向它自己。</li></ul>' },
      { h: '易错点', html: '<p>别把「单方法接口」理解成「接口里只能有一个方法」——准确说法是只有一个<strong>抽象方法</strong>。</p>' }
    ],
    sourceHints: [
      { title: 'Java 8 核心高频新特性（博客园）', url: 'https://www.cnblogs.com/gjx1230/p/21018618', note: 'Lambda 与匿名内部类区别为面试高频追问' },
      { title: 'List of Java 8 Interview questions（GitHub PDF）', url: 'https://github.com/TaranjyotS/InterviewPrep/raw/main/interview_questions/Java-1%20Interview%20Questions.pdf', note: '函数式接口与 Lambda 基础题' },
      { title: 'Java 8-21 新特性（阿里云）', url: 'https://developer.aliyun.com/article/1735783', note: '函数式接口与特化接口' }
    ],
    refs: [
      { title: 'Lambda Expressions - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/lambdaexpressions.html', supports: '函数式接口定义（一个抽象方法，可含 default/static）、Lambda 与匿名内部类的对比、标准函数式接口' },
      { title: 'JLS 8 §15.27 Lambda Expressions', url: 'https://docs.oracle.com/javase/specs/jls/se8/html/jls-15.html#jls-15.27', supports: 'Lambda 表达式的语法与作用域规则' }
    ]
  },
  {
    id: 'java-stream-basics',
    title: 'Stream 中间操作和终止操作有什么区别？map 和 flatMap 区别？为什么流只能消费一次？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:46',
    read: 6,
    hot: true,
    tags: ['Stream', 'Java 8', '惰性求值'],
    summary: 'Stream 不存数据、不改源、惰性求值、一次性消费；中间操作返回新流且不立即执行，终止操作触发整条流水线；map 一对一，flatMap 一对多并扁平化。',
    sections: [
      { h: '30 秒速答', html: '<p>官方列出的 Stream 五个特点：<strong>No storage</strong>（不存元素）、<strong>Functional in nature</strong>（不改数据源）、<strong>Laziness-seeking</strong>（中间操作惰性）、<strong>Possibly unbounded</strong>（可无限）、<strong>Consumable</strong>（元素一生只访问一次）。中间操作如 <code>filter</code>/<code>map</code> 返回新流；终止操作如 <code>forEach</code>/<code>collect</code>/<code>sum</code> 才真正开始遍历。终止后流水线被视为已消费，想再用要回数据源重新取流。</p>' },
      { h: '展开', html: '<p><code>map</code> 是一对一映射，每个元素变成一个结果元素；<code>flatMap</code> 是一对多，先把每个元素变成一个流，再把所有流摊平成一个流。中间操作还分无状态（filter、map）和有状态（distinct、sorted）：有状态操作可能需要先看到全部输入才能产出结果，并行时可能缓冲大量数据。</p>' },
      { h: '场景与取舍', html: '<p>过滤-映射-聚合这类链式数据处理用 Stream 可读性好；<code>filter → map → findFirst</code> 这类短路管线不必遍历全部数据。但 Stream 不是数组：需要反复随机访问、要复用结果时，先 <code>collect</code> 成集合。并行流不是万能加速，数据源要适合拆分且操作无副作用。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么第二次用同一个流会报错？</strong> 官方：终止操作后 pipeline 已 consumed，必须重新从数据源获取新流。</li><li><strong>流会修改原集合吗？</strong> 不会，操作产生新流；不要在管线里修改数据源，官方称之为 non-interference。</li><li><strong>peek 是中间操作还是终止操作？</strong> 中间操作，没有终止操作时 peek 不会执行。</li></ul>' },
      { h: '易错点', html: '<p>说「Stream 是另一种集合」是错的：官方原话是 a stream is not a data structure that stores elements，它只是数据源上的计算管线。</p>' }
    ],
    sourceHints: [
      { title: 'Java 8-21 新特性（阿里云）', url: 'https://developer.aliyun.com/article/1735783', note: 'Stream 特点与中间/终止操作、map/flatMap' },
      { title: 'List of Java 8 Interview questions（GitHub PDF）', url: 'https://github.com/TaranjyotS/InterviewPrep/raw/main/interview_questions/Java-1%20Interview%20Questions.pdf', note: 'Stream 关键方法与 map/flatMap 题' },
      { title: 'Java8 核心高频新特性（博客园）', url: 'https://www.cnblogs.com/gjx1230/p/21018618', note: '流只能消费一次作为面试坑点' }
    ],
    refs: [
      { title: 'java.util.stream package summary (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/stream/package-summary.html', supports: 'Stream 五个特点、中间/终止操作、惰性与一次性消费、有状态/无状态、non-interference' },
      { title: 'Stream (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/stream/Stream.html', supports: 'map 与 flatMap 的方法语义' }
    ]
  },
  {
    id: 'java-optional-default-methods',
    title: 'Optional 解决什么问题？Java 8 为什么给接口加 default 方法？',
    category: 'Java',
    date: '2026-12-01',
    time: '23:47',
    read: 5,
    hot: false,
    tags: ['Optional', 'default 方法', 'Java 8'],
    summary: 'Optional 是「可能有值也可能没值」的容器，强迫调用方显式处理空值；default 方法让接口能在不破坏老实现的前提下新增方法。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>Optional</strong> 是容器对象，可能含一个非 null 值，也可能为空；用 <code>ofNullable</code>/<code>ifPresent</code>/<code>orElse</code> 等方法显式表达「可能没值」，让空值成为 API 契约的一部分。<strong>default 方法</strong>是接口里带实现的方法，目的是给已有接口加新功能时保持与旧实现类的二进制兼容。</p>' },
      { h: '展开', html: '<p>Optional Javadoc：它是 value-based class，不要用 <code>==</code>、identity hash code 或同步来判断；<code>get()</code> 在无值时会抛 <code>NoSuchElementException</code>，所以更推荐 <code>orElse</code>/<code>orElseGet</code>/<code>orElseThrow</code>。default 方法方面，官方教程的原话是：enable you to add new functionality to the interfaces of your libraries and ensure binary compatibility with code written for older versions。</p>' },
      { h: '场景与取舍', html: '<p>方法「可能没有结果」时返回 <code>Optional&lt;T&gt;</code> 比返回 null 更清楚；但别把它用在字段、参数或集合元素里，也没必要每个返回都包一层。接口演进时优先 default 方法；如果两个父接口提供同名 default，实现类必须显式重写消歧。</p>' },
      { h: '高频追问', html: '<ul><li><strong>of 和 ofNullable 区别？</strong> of 要求非 null，传 null 直接 NPE；ofNullable 把 null 变成 empty。</li><li><strong>orElse 和 orElseGet 区别？</strong> orElse 的参数会立即求值，orElseGet 的 Supplier 只在无值时调用。</li><li><strong>default 方法算重写吗？</strong> 实现类不重写就继承默认实现；子接口可重新声明为抽象或覆盖它。</li></ul>' },
      { h: '易错点', html: '<p>把 Optional 当「消灭 NPE 的银弹」是错的：直接对 Optional 调 <code>get()</code> 依然会抛异常，关键是显式处理空值分支。</p>' }
    ],
    sourceHints: [
      { title: 'Java 8-21 新特性（阿里云）', url: 'https://developer.aliyun.com/article/1735783', note: 'Optional 与 default 方法考点' },
      { title: 'List of Java 8 Interview questions（GitHub PDF）', url: 'https://github.com/TaranjyotS/InterviewPrep/raw/main/interview_questions/Java-1%20Interview%20Questions.pdf', note: 'Optional、default methods 高频题' },
      { title: 'Java 基础面试题大总结(2)（阿里云）', url: 'https://developer.aliyun.com/article/929213', note: 'Java 8 接口 default 方法演进' }
    ],
    refs: [
      { title: 'Optional (Java Platform SE 8)', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/Optional.html', supports: 'Optional 定义、value-based 特性、of/ofNullable/get/orElse 系列语义' },
      { title: 'Default Methods - The Java Tutorials', url: 'https://docs.oracle.com/javase/tutorial/java/IandI/defaultmethods.html', supports: 'default 方法的动机是接口演进与二进制兼容、冲突处理规则' }
    ]
  },
  {
    id: 'ai-agent-what-is',
    title: '什么是 AI Agent？和普通 LLM 调用、和 Workflow 有什么区别？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:31',
    read: 6,
    hot: true,
    tags: ['Agent', 'Workflow', '概念'],
    summary: 'Agent 的本质不是「会调工具」，而是控制权交给模型：Workflow 由代码预定义路径，Agent 由 LLM 动态决定流程和工具使用。能用固定路径解决的就别上 Agent。',
    sections: [
      { h: '30 秒速答', html: '<p>Anthropic 在《Building effective agents》里把两者放在同一个大类（agentic systems）下，用一个标准切开：<strong>Workflow 是「LLM 和工具由预定义代码路径编排」，Agent 是「LLM 动态决定自己的流程和工具使用，掌握如何完成任务的控制权」</strong>。</p><p>所以关键不在有没有调用工具、也不在轮数多少，而在<strong>下一步由谁决定</strong>：写死在代码里的是 workflow，由模型临场判断的是 agent。普通 LLM 调用则是单次「输入 → 输出」，没有工具、没有环境反馈、没有循环。</p>' },
      { h: '展开：三层理解', html: '<ul><li><strong>最简形态</strong>：官方称 augmented LLM——一个加了检索、工具、记忆的模型调用，这是所有 agentic 系统的积木。</li><li><strong>工程形态</strong>：模型 + 工具 + 记忆 + 循环控制，跑在循环里，每一步都从环境取 ground truth（工具结果、代码执行结果）来判断进展，并设置停止条件（例如最大迭代次数）。</li><li><strong>判断边界</strong>：步骤能提前预测、路径可以写死 → workflow；步骤数不可预测、路径无法硬编码 → agent。</li></ul>' },
      { h: '场景与取舍', html: '<p>官方明确建议：<strong>先找最简单的方案，只在需要时增加复杂度</strong>，甚至可能根本不需要 agentic 系统。原因是 agent 用延迟和成本换任务表现，而且错误会<strong>复合</strong>——一步跑偏，后面全跑偏。对于很多应用，单次 LLM 调用加上检索和少样本示例就够。</p><p>真要上 agent 的场景通常是：开放式问题、步骤数不可预测、且环境允许你信任模型自主决策（官方强调要在沙箱里充分测试并加护栏）。</p>' },
      { h: '高频追问', html: '<ul><li><strong>生产里到底用哪个？</strong> 常见做法是 workflow 骨架 + 个别节点用 agent：整体路径可控，局部留出自主动决策的空间。</li><li><strong>RAG 算 Agent 吗？</strong> 不算。RAG 是一种检索增强方法，agent 可以用它，但两者不等价。</li><li><strong>多轮对话算 Agent 吗？</strong> 不算。多轮只说明有历史，不说明模型在决定路径。</li></ul>' },
      { h: '易错点', html: '<ul><li>把「调了工具」当成 agent 的定义，忽略控制权这一层。</li><li>把 CoT（只在脑内推理）当成 agent，它没有动作和环境反馈。</li><li>只讲能力不讲代价：不说停止条件、沙箱、可观测性，落地就会被打回。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Agent 面试问答全集（GitHub）', url: 'https://github.com/caicongyang/ai-agent-demo/blob/main/Agent%E9%9D%A2%E8%AF%95%E9%97%AE%E7%AD%94%E5%85%A8%E9%9B%86.md', note: '公开题集，含「什么是 AI Agent、和传统程序的区别」' },
      { title: '2026 大厂 AI Agent 高频面试题 Top50', url: 'https://adg.csdn.net/6a86f7a4662f9a54cb9ef3e2.html', note: 'Tools/Workflow/Agent 区分标注字节、阿里、腾讯几乎必出' }
    ],
    refs: [
      { title: 'Anthropic - Building effective agents', url: 'https://www.anthropic.com/engineering/building-effective-agents', supports: 'workflows 与 agents 的定义差异、augmented LLM 是基本积木、建议先找最简方案、agent 用延迟成本换表现且错误会复合' }
    ]
  },
  {
    id: 'ai-agent-components',
    title: 'AI Agent 的核心组件有哪些？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:30',
    read: 5,
    hot: true,
    tags: ['Agent', '组件', '工具'],
    summary: '最小可用集合是四件：模型负责决策、工具负责动作、记忆负责跨轮信息、循环控制负责收口。规划通常不是一个独立模块，而是写在提示词和循环里的策略。',
    sections: [
      { h: '30 秒速答', html: '<p>按职责拆四层：</p><ul><li><strong>模型</strong>：理解、推理、决定下一步调什么。</li><li><strong>工具</strong>：动作接口，每个工具要有名字、说明、参数 schema 和真实执行函数。</li><li><strong>记忆</strong>：窗口内的短期上下文 + 窗口外的持久存储。</li><li><strong>循环控制</strong>：最大步数、token 预算、超时、错误处理、终止条件。</li></ul><p>面试里被问「规划器呢」，正确的答法是：规划多数时候不是独立组件，而是提示词里的策略（先规划再执行）或循环里的一种模式，不需要单独立一个「Planner 模块」。</p>' },
      { h: '展开：官方视角', html: '<p>Anthropic 把基本积木定义成 <strong>augmented LLM</strong>——在模型上叠加检索、工具、记忆，并强调两件事：这些能力要针对具体场景裁剪，且要给模型一个易用、文档清晰的接口。紧接着一句更关键：agent 通常是<strong>「LLM 在循环中基于环境反馈使用工具」</strong>，实现往往很直接，所以<strong>工具集和它的文档设计得好不好，直接决定 agent 能不能用</strong>。</p>' },
      { h: '场景与取舍', html: '<p>组件齐全不等于可用。真正拉开差距的是三件工程件：<strong>工具描述质量</strong>（描述含糊会让模型选错或填错参数）、<strong>可观测性</strong>（每步的思考、调用、结果都要能回放）、<strong>失败处理</strong>（超时、空结果、格式错误怎么继续）。反过来，工具不是越多越好：工具越多，描述占的上下文越大，误选概率越高。</p>' },
      { h: '高频追问', html: '<ul><li><strong>记忆存在哪？</strong> 短期放上下文（消息历史/摘要），长期放外部存储，用时检索回注入，别指望模型自己记住。</li><li><strong>工具怎么注册？</strong> 注册表 + JSON Schema，运行时按任务动态加载子集，而不是把全部工具一次性塞给模型。</li><li><strong>少了哪个组件最致命？</strong> 循环控制。没有停止条件的 agent 等于一个会自己烧钱的死循环。</li></ul>' },
      { h: '易错点', html: '<ul><li>把「记忆」等同于「向量数据库」，忽略窗口内的上下文管理。</li><li>把 Planner 说成必备组件，讲不出它在代码里到底是什么。</li><li>只报组件名，不讲组件之间的数据怎么流。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Agent 面试问答全集（GitHub）', url: 'https://github.com/caicongyang/ai-agent-demo/blob/main/Agent%E9%9D%A2%E8%AF%95%E9%97%AE%E7%AD%94%E5%85%A8%E9%9B%86.md', note: '含「Agent 的核心组件有哪些」一题' },
      { title: 'Agent 全栈开发面试问答（CSDN）', url: 'https://agent.csdn.net/6a81279e10ee7a33f29b9bd1.html', note: '给出 LLM/Prompt/Memory/Planning/Tool/Reflection 的分层表' }
    ],
    refs: [
      { title: 'Anthropic - Building effective agents', url: 'https://www.anthropic.com/engineering/building-effective-agents', supports: 'augmented LLM 的三类增强（检索/工具/记忆）；agent 是 LLM 在循环中基于环境反馈使用工具；工具集与文档设计至关重要' }
    ]
  },
  {
    id: 'ai-tools-workflow-agent-copilot',
    title: 'Tools、Workflow、Agent、Copilot 到底怎么划分？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:29',
    read: 5,
    hot: true,
    tags: ['Workflow', 'Agent', 'Copilot', '架构'],
    summary: '分界线只有一条：谁决定下一步。工具是被调用的原子能力，Workflow 是代码写死的编排，Agent 由模型动态决定路径，Copilot 由人主导、模型只给建议。',
    sections: [
      { h: '30 秒速答', html: '<p>四者不在一个层次上：</p><ul><li><strong>Tool</strong>：原子能力（查库、搜索、发邮件），本身不做决策。</li><li><strong>Workflow</strong>：把多个步骤按<strong>预定义代码路径</strong>编排起来，路径固定。</li><li><strong>Agent</strong>：<strong>由模型动态决定</strong>流程和工具使用，路径不固定。</li><li><strong>Copilot</strong>：人做决策、模型做建议或补全，人始终在环里拍板。</li></ul><p>一句话：Tool 是被调用的，Workflow 是被编排的，Agent 是自主决策的，Copilot 是人机协同的。</p>' },
      { h: '展开：拿客服场景验证', html: '<p>同一个客服系统可以是四种东西：只提供「查订单」接口 → Tool；「用户问物流就查物流、问退款就走退款」写死分支 → Workflow；让它自己判断该查订单还是该转人工、必要时连续调几个工具 → Agent；坐席写回复、模型给草稿 → Copilot。</p><p>官方的划分标准也在这：workflow 是 LLM 与工具由预定义代码路径编排，agent 是 LLM 动态指挥自己的流程与工具使用。注意官方把两者统称 agentic systems，说明它们是同一个连续谱上的两端，不是互斥的阵营。</p>' },
      { h: '场景与取舍', html: '<p>选择依据是<strong>路径可预测性 + 出错代价</strong>：路径固定、要求稳定可审计（审批流、单据流转）→ Workflow；步骤数不可预测、需要临场探索 → Agent；决策责任在人（医疗、法务、资金）→ Copilot。生产里最常见的形态是<strong>Workflow 骨架 + 关键节点嵌 Agent</strong>：主干可控，局部灵活。</p>' },
      { h: '高频追问', html: '<ul><li><strong>Workflow 是不是就落后？</strong> 不是。官方明确 workflow 在定义良好的任务上提供可预测性和一致性，agent 才用灵活性和模型决策换这两样。</li><li><strong>Agent 能不能退化成 Workflow？</strong> 能，而且经常应该退化——把稳定下来的路径固化成 workflow，成本立刻降一个量级。</li><li><strong>Copilot 和 Agent 的界线？</strong> 谁承担后果。人拍板的是 Copilot，模型自己执行的是 Agent。</li></ul>' },
      { h: '易错点', html: '<ul><li>把三者当同义词，答不出区别就堆名词。</li><li>默认「越自主越高级」，忽略成本、可审计性和错误复合。</li><li>把「用了 LangChain」当成用了 Agent，框架和架构层次不是一回事。</li></ul>' }
    ],
    sourceHints: [
      { title: '2026 大厂 AI Agent 高频面试题 Top50', url: 'https://adg.csdn.net/6a86f7a4662f9a54cb9ef3e2.html', note: 'Tools/Workflow/Agent 三者区别，标注字节、阿里、腾讯几乎必出' },
      { title: 'Agent 全栈开发面试问答（CSDN）', url: 'https://agent.csdn.net/6a81279e10ee7a33f29b9bd1.html', note: '按「谁定下一步」给出 Workflow/Agent/Copilot 对照表' }
    ],
    refs: [
      { title: 'Anthropic - Building effective agents', url: 'https://www.anthropic.com/engineering/building-effective-agents', supports: 'workflows 与 agents 的官方定义；workflow 提供可预测性与一致性、agent 适合需要灵活性与模型决策的场景；以 prompt chaining 为例说明预定义编排模式' }
    ]
  },
  {
    id: 'ai-agent-vs-function-calling',
    title: 'Agent 一定要多轮工具调用吗？Function Calling 就等于 Agent 吗？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:28',
    read: 5,
    hot: false,
    tags: ['Function Calling', 'Agent', '概念'],
    summary: '两问都不成立。判据是「谁决定下一步」而不是调用次数；Function Calling 只是动作接口——模型输出调用意图，代码执行，它可以服务 Agent，也可以只是 Workflow 里的一步。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>不一定多轮</strong>：一次调用也可能是 agent，只要这次调用是模型自己判断「该调这个工具、然后收工」。反过来，固定跑五轮的流程仍然是 workflow。</p><p><strong>Function Calling 不等于 Agent</strong>：官方描述得很清楚——模型根据你给的函数生成调用和结构化参数，<strong>由你的应用执行函数并把结果返回给模型</strong>。它解决的是「怎么把自然语言意图变成结构化调用」，不解决规划、记忆、停止条件、错误恢复。</p>' },
      { h: '展开：三步链路', html: '<p>官方文档把 function calling 拆成三步：<br>① 带上工具定义和用户输入调用模型；<br>② 用模型返回的 <code>tool_calls</code>（含 name、arguments、id）去真正执行你的函数；<br>③ 再把函数结果作为 <code>tool</code> 消息回填，二次调用模型拿最终答复。</p><p>这条链路本身就是需要工程化的地方：参数是模型生成的 JSON，要校验；工具可能超时或返回空；多个无依赖的调用可以并行发出去。官方也说明并行调用是为了减少往返、提升性能。</p>' },
      { h: '场景与取舍', html: '<p>只有单个应用、只调自家几个函数时，直接上 function calling 最省事，链路清晰好调试。当工具要被多个客户端复用、或工具数量和类型爆炸时，才值得引入 MCP 这类标准化接入层。把「要不要上协议」和「要不要上 agent」分开判断，是两个正交的决策。</p>' },
      { h: '高频追问', html: '<ul><li><strong>Function Calling 就等于 Agent 吗？</strong> 不等于。它是 agent 的动作接口之一，agent 还需要规划、状态、停止条件和错误恢复。</li><li><strong>模型到底执行了函数吗？</strong> 没有。模型只产出调用指令，执行永远在你的代码里，这也正是权限控制该放的位置。</li><li><strong>并行调用什么时候能并发？</strong> 看工具之间有没有依赖；无依赖并发，有依赖必须串行等上一步结果。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「模型自己调了接口」，把执行主体搞错。</li><li>用正则去抠模型输出的调用参数，而不是用原生结构化调用。</li><li>把「多轮」当 agent 的判据，答不出控制权这一层。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Agent 面试速成清单（MCP 技术社区）', url: 'https://mcp.csdn.net/6a2e2bce662f9a54cb7eafc5.html', note: '明确列出「Agent 一定要多轮工具调用吗」「Function calling 就等于 Agent 吗」两问' },
      { title: '2026 大厂 AI Agent 工程化面试 12 道真题', url: 'https://15386.cn/a/471652.html', note: '强调模型只产指令、代码才执行这一层' }
    ],
    refs: [
      { title: 'Microsoft Learn - How to use function calling', url: 'https://learn.microsoft.com/en-us/azure/ai-services/openai/how-to/function-calling', supports: '模型生成函数调用与结构化参数、由应用执行并把结果返回模型的表述；三步流程；并行函数调用可减少往返并提升性能' }
    ]
  },
  {
    id: 'ai-react-paradigm',
    title: '什么是 ReAct 范式？Thought / Action / Observation 循环怎么走？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:27',
    read: 7,
    hot: true,
    tags: ['ReAct', 'Agent', '推理'],
    summary: 'ReAct 让模型交错产出「推理轨迹」和「动作」：推理负责更新计划和处理异常，动作负责向外部取信息。循环是 Thought → Action → Observation → 再 Thought，直到能回答或触发停止条件。',
    sections: [
      { h: '30 秒速答', html: '<p>ReAct = Reasoning + Acting，来自 2022 年的论文《ReAct: Synergizing Reasoning and Acting in Language Models》。核心是让模型<strong>交错生成推理轨迹和任务动作</strong>：推理轨迹帮它归纳、跟踪、更新行动计划并处理异常；动作让它接触知识库或环境拿到新信息。</p><p>工程上的循环就是三步转圈：<strong>Thought</strong>（现在缺什么、下一步做什么）→ <strong>Action</strong>（调哪个工具、什么参数）→ <strong>Observation</strong>（工具返回什么）→ 再 Thought 判断够了没有。</p>' },
      { h: '展开：论文证据', html: '<p>论文在 HotpotQA 和 Fever 上验证：ReAct 通过与一个简单的 Wikipedia API 交互，<strong>缓解了 CoT 里常见的幻觉和错误传播</strong>，并生成比纯推理更可解释的解题轨迹。在两个交互式决策基准上，只给一两个示例的情况下，ReAct 相对模仿学习和强化学习方法的绝对成功率分别高出 <strong>34%（ALFWorld）和 10%（WebShop）</strong>。</p><p>要背下来的因果链：推理让行动有方向，行动让推理有事实依据——这正是它能压住幻觉的原因。</p>' },
      { h: '场景与取舍', html: '<p>适合：需要外部事实、需要多步探索、单次回答拿不准的任务（检索问答、故障排查、多源核实）。不适合：一次检索就能答的问题——多绕几轮只是把延迟和 token 翻倍。</p><p>代价要说清楚：步数线性增长带来成本增长，长任务容易跑偏，所以必须配最大步数和预算上限；工具返回的 Observation 往往是噪声大户，要做截断或摘要。</p>' },
      { h: '高频追问', html: '<ul><li><strong>和 CoT 的区别？</strong> CoT 只在模型脑内推，不与外部交互；ReAct 中间会<strong>真的调工具</strong>，用外部结果纠正推理。</li><li><strong>Observation 怎么回填？</strong> 作为工具结果消息回填，并明确标注来源是工具而非模型自己说的，避免模型把自己的话当事实。</li><li><strong>ReAct 是框架吗？</strong> 不是，它是一种提示与循环范式，LangChain、LangGraph 之类才是实现载体。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 ReAct 讲成「想一想再做」，丢掉 Observation 这一环，那就退化成 CoT 了。</li><li>只说优点不说跑偏和成本。</li><li>不设停止条件，把「模型会自己停」当默认行为。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Agent 面试问答全集（GitHub）', url: 'https://github.com/caicongyang/ai-agent-demo/blob/main/Agent%E9%9D%A2%E8%AF%95%E9%97%AE%E7%AD%94%E5%85%A8%E9%9B%86.md', note: '含「什么是 ReAct 范式、工作原理、优缺点」' },
      { title: 'AI Agent 开发岗面经', url: 'http://www.sheratonhq.com/news/67970', note: '提到面试常要求讲清 Thought/Action/Observation，甚至手写简易 ReAct 循环' }
    ],
    refs: [
      { title: 'ReAct: Synergizing Reasoning and Acting in Language Models (arXiv 2210.03629)', url: 'https://arxiv.org/abs/2210.03629', supports: '交错生成推理轨迹与动作；推理帮助归纳跟踪更新计划与处理异常；HotpotQA/Fever 上缓解幻觉与错误传播；ALFWorld +34%、WebShop +10% 绝对成功率' }
    ]
  },
  {
    id: 'ai-react-plan-reflexion',
    title: 'ReAct、Plan-and-Execute、Reflexion 怎么选？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:26',
    read: 6,
    hot: true,
    tags: ['ReAct', 'Plan-and-Execute', 'Reflexion', '选型'],
    summary: 'ReAct 走一步看一步，灵活但长任务易跑偏；Plan-and-Execute 先出完整计划再执行，省重复推理但计划错要重规划；Reflexion 用语言反馈做自我反思，写进记忆供下次尝试，不更新权重。',
    sections: [
      { h: '30 秒速答', html: '<ul><li><strong>ReAct</strong>：每步都重新决策，灵活、可纠错，代价是重复推理多、长任务容易偏。</li><li><strong>Plan-and-Execute</strong>：先产出完整计划，再逐步执行，减少重复规划开销；风险是计划一旦错，后面全错，需要重规划机制。</li><li><strong>Reflexion</strong>：执行后根据反馈写一段反思，存进记忆，下次尝试时带着反思再做；<strong>不改模型权重</strong>。</li></ul><p>选择看两点：任务路径能不能提前分解，以及有没有可用的反馈信号。</p>' },
      { h: '展开：Reflexion 到底做了什么', html: '<p>论文原话是：不通过更新权重，而是通过<strong>语言反馈（linguistic feedback）</strong>来强化 agent——agent 对任务反馈信号做语言层面的反思，把反思文本维护在一个<strong>情景记忆缓冲（episodic memory buffer）</strong>里，从而在后续尝试中做出更好的决策。它支持标量或自由文本、外部或内部模拟等多种反馈来源。</p><p>论文报告的典型数字：在 HumanEval 上达到 <strong>91% pass@1</strong>，而当时 GPT-4 是 80%。这类提升的前提是有明确反馈（单测过没过），没有反馈信号时反思就是自说自话。</p>' },
      { h: '场景与取舍', html: '<p>探索性任务、工具多且不确定该用哪个 → ReAct。步骤可以提前拆清（写报告、批量处理）→ Plan-and-Execute，省掉每步重新规划的 token。可重复试错且有客观反馈（跑测试、跑环境）→ Reflexion。</p><p>生产里很少纯用一种：常见是<strong>计划层用 Plan-and-Execute 定框架，执行层用 ReAct 灵活走，失败了才触发一次反思</strong>，并给反思设上限，否则会陷入「反思—重试—再反思」的死循环。</p>' },
      { h: '高频追问', html: '<ul><li><strong>Reflexion 算微调吗？</strong> 不算。它不动权重，改的是上下文里的反思文本。</li><li><strong>反思几次够？</strong> 必须有上限和熔断：连续 N 次没有新信息就终止，改走降级或转人工。</li><li><strong>Plan-and-Execute 的计划错了怎么办？</strong> 要有重规划触发条件（执行结果与预期偏差、连续失败），否则就是一路错到底。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 Reflexion 说成「强化学习训练」，它恰恰是不训练。</li><li>只背三者名字，说不出各自失败模式。</li><li>忽略混合使用才是主流答案。</li></ul>' }
    ],
    sourceHints: [
      { title: '2026 大厂 AI Agent 高频面试题 Top50', url: 'https://adg.csdn.net/6a86f7a4662f9a54cb9ef3e2.html', note: '含「ReAct、Plan-and-Execute、Reflexion 怎么选」，标注字节/阿里' },
      { title: '2026 大模型智能体面试指南（CSDN）', url: 'https://blog.csdn.net/weixin_30558697/article/details/168503174', note: '给出三种范式的对比与适用场景' }
    ],
    refs: [
      { title: 'Reflexion: Language Agents with Verbal Reinforcement Learning (arXiv 2303.11366)', url: 'https://arxiv.org/abs/2303.11366', supports: '通过语言反馈而非更新权重强化 agent；反思文本存入情景记忆缓冲；支持多种反馈来源；HumanEval 91% pass@1 对比 GPT-4 80%' },
      { title: 'ReAct (arXiv 2210.03629)', url: 'https://arxiv.org/abs/2210.03629', supports: 'ReAct 的交错推理-动作机制与适用任务类型' }
    ]
  },
  {
    id: 'ai-agent-loop-prevention',
    title: 'Agent 死循环了怎么办？检测和恢复怎么做？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:25',
    read: 6,
    hot: true,
    tags: ['死循环', '稳定性', '工程化'],
    summary: '先能识别三种典型循环，再用三层闸门兜住：最大步数与 token 预算、最近 N 步动作指纹去重、无新信息判据。恢复分档：提示换路 → 压缩上下文重启 → 降级或转人工。',
    sections: [
      { h: '30 秒速答', html: '<p>三种典型形态：<strong>同工具同参数反复调</strong>、<strong>A 的结果喂给 B、B 的结果又喂回 A</strong>、<strong>一直自我反思但从不执行动作</strong>。</p><p>三层闸门：① 硬上限（最大步数、token 预算、单工具超时）；② 行为指纹去重（最近 N 步的「工具名 + 参数」是否重复且无新信息）；③ 进度判据（本轮是否产生了新的有效信息）。</p><p>恢复分三档：轻→ 插一条提示让它换思路；中→ 压缩上下文摘要后重启循环；重→ 降级为普通问答或转人工。</p>' },
      { h: '展开：官方怎么收口', html: '<p>Anthropic 描述 agent 时明确提到：任务通常在完成时终止，但<strong>也常设置停止条件（例如最大迭代次数）来保持控制</strong>。这不是可选项，是 agent 定义的组成部分。</p><p>另一个官方细节很能说明「预算要显式写进提示词」：在多 agent 研究系统里，早期版本会为一个简单问题<strong>开出 50 个子 agent</strong>、无休止地搜不存在的来源。他们的解法不是加更多代码判断，而是把「简单事实查找 1 个 agent、3–10 次工具调用；复杂研究 10 个以上子 agent」这类<strong>投入规则写进提示词</strong>。</p>' },
      { h: '场景与取舍', html: '<p>闸门要分层，因为代价不同：硬上限最便宜但最粗暴（会砍掉本来能成功的长任务）；指纹去重更精准但需要记录动作历史；进度判据最贴近本质，但「有没有新信息」本身要靠规则或小模型判断，成本最高。</p><p>顺序上先便宜后贵：先看预算，再看重复，最后才上判据模型。另外要区分「模型笨」和「工具不给信息」——多数循环是工具返回空、返回格式不可用、或工具描述含糊导致模型反复试，改工具比改提示词有效。</p>' },
      { h: '高频追问', html: '<ul><li><strong>只设最大轮次够不够？</strong> 不够。有的任务轮次少但每轮塞进巨大上下文，token 早就爆了，必须同时设 token 预算。</li><li><strong>反思失败几次要停？</strong> 设熔断：连续若干次反思后仍无进展就终止，返回兜底结果并记日志，不能无限反思。</li><li><strong>怎么让循环可观测？</strong> 每步记录思考、工具名、参数、结果摘要、耗时和 token，出问题能回放。</li></ul>' },
      { h: '易错点', html: '<ul><li>只答「加个最大轮数」就结束，忽略 token、超时、重复检测。</li><li>把死循环全归因于模型能力，不去查工具返回质量。</li><li>没有降级路径：一旦熔断就抛异常给用户，而不是给一个可用的兜底答复。</li></ul>' }
    ],
    sourceHints: [
      { title: '2026 大厂 AI Agent 高频面试题 Top50', url: 'https://adg.csdn.net/6a86f7a4662f9a54cb9ef3e2.html', note: '含「Agent 死循环了怎么办，检测和恢复策略」，标注字节/阿里/蚂蚁' },
      { title: 'Agent 开发岗面试实录', url: 'http://rexai.top/posts/2026-11-09-agent-interview', note: '给出 JSON 校验层、最大轮次硬退出、幂等键等工程做法' }
    ],
    refs: [
      { title: 'Anthropic - Building effective agents', url: 'https://www.anthropic.com/engineering/building-effective-agents', supports: 'agent 常在完成时终止，但也常设置停止条件（如最大迭代次数）来保持控制' },
      { title: 'Anthropic - How we built our multi-agent research system', url: 'https://www.anthropic.com/engineering/multi-agent-research-system', supports: '早期 agent 为简单查询生成 50 个子 agent 的失败模式；用提示词中的投入规则约束 effort' }
    ]
  },
  {
    id: 'ai-handwrite-react-loop',
    title: '手写一个可中断的 ReAct 循环（代码题）',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:24',
    read: 7,
    hot: false,
    tags: ['ReAct', '代码题', '状态机'],
    summary: '最小实现就六件事：状态、工具注册表、一次模型调用、解析调用意图、执行并回填、终止判断。加分的四件：参数校验、结果截断、异常兜底、可在工具调用前挂起。',
    sections: [
      { h: '30 秒速答', html: '<p>面试写伪代码，把边界写出来比把代码写长更重要：</p><pre><code>state = { messages: [user], steps: 0, budget: N }\nwhile state.steps &lt; MAX_STEPS and state.budget &gt; 0:\n    resp = llm(messages=state.messages, tools=registry.schemas)\n    if not resp.tool_calls:\n        return resp.text                 # 模型认为可以答了\n    for call in resp.tool_calls:\n        args = validate(call.name, call.arguments)   # schema 校验\n        if args is None:\n            append(tool_result(call.id, "invalid_args"))\n            continue\n        if needs_approval(call):         # 高危操作挂起\n            checkpoint(state); return PENDING\n        try:\n            out = registry.run(call.name, args)\n        except Exception as e:\n            out = f"tool_error: {e}"\n        append(tool_result(call.id, truncate(out)))\n    state.steps += 1\nreturn fallback_answer(state)            # 超预算兜底</code></pre>' },
      { h: '展开：每行在防什么', html: '<ul><li><code>MAX_STEPS</code> / <code>budget</code>：防死循环和成本失控，官方也把最大迭代次数列为标准停止条件。</li><li><code>validate</code>：模型生成的参数是不可信输入，类型、必填、枚举都要在代码里校验。</li><li><code>truncate</code>：工具结果常常是上下文膨胀的主因，先截断再摘要。</li><li><code>checkpoint</code>：高危动作（写库、转账、发邮件）前落盘，人工批准后从断点继续。</li><li><code>fallback</code>：熔断后要给可用答复，而不是抛异常。</li></ul>' },
      { h: '场景与取舍', html: '<p>手写适合理解机制和极轻量场景。要持久化、要断点恢复、要人工介入、要时间旅行式回放时，直接用 LangGraph 这类 runtime 更划算——它把这些做成了基础设施：checkpointer 存每步状态，interrupt 暂停等人，store 存跨会话记忆。</p><p>但面试的加分点恰恰是：你知道这些能力背后是什么，而不是只会调 API。</p>' },
      { h: '高频追问', html: '<ul><li><strong>history 会不会无限长？</strong> 会，所以要有滑动窗口或摘要压缩，工具大输出只留关键字段。</li><li><strong>怎么支持人工审批？</strong> 在执行前持久化状态并返回挂起标记，批准后用同一个 thread 恢复。</li><li><strong>并行调用怎么加？</strong> 无依赖的 tool_calls 并发执行，结果按 id 对应回填。</li></ul>' },
      { h: '易错点', html: '<ul><li>写成死循环：没有终止条件，或终止条件只看轮数不看预算。</li><li>把工具异常直接抛出循环，导致整轮失败。</li><li>把模型输出当可信数据直接拼进 SQL 或命令。</li></ul>' }
    ],
    sourceHints: [
      { title: 'AI Agent 开发岗面经', url: 'http://www.sheratonhq.com/news/67970', note: '提到面试官会让手写简易 ReAct 循环' },
      { title: '2026 大模型智能体面试指南（CSDN）', url: 'https://blog.csdn.net/weixin_30558697/article/details/168503174', note: '给出可中断 ReAct 循环示例，强调白名单、截断、恢复' }
    ],
    refs: [
      { title: 'Anthropic - Building effective agents', url: 'https://www.anthropic.com/engineering/building-effective-agents', supports: 'agent 是 LLM 在循环中基于环境反馈使用工具；常用停止条件（如最大迭代次数）' },
      { title: 'LangGraph - Persistence', url: 'https://docs.langchain.com/oss/python/langgraph/persistence', supports: 'checkpointer 按 thread 保存图状态、支持断点恢复与 human-in-the-loop' }
    ]
  },
  {
    id: 'ai-function-calling-principle',
    title: 'Function Calling 的原理是什么？模型真的执行了函数吗？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:23',
    read: 6,
    hot: true,
    tags: ['Function Calling', '工具调用', '原理'],
    summary: '模型不执行函数，只产出「调用意图 + 结构化参数」，执行永远在你的应用里。这条链路是三步往返：带工具定义请求 → 用 tool_calls 执行 → 结果回填再请求。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>模型没有执行任何函数</strong>。官方原话是：模型根据你指定的函数生成函数调用和结构化参数，<strong>由你的应用执行函数并把结果返回给模型</strong>，所以动作始终在你自己手里。</p><p>链路三步：① 带 <code>tools</code> 定义和用户输入请求模型；② 模型返回 <code>tool_calls</code>（函数名 + JSON 参数 + id），你的代码去执行；③ 把结果以 <code>tool</code> 消息按 id 回填，再次请求模型拿最终答复。</p>' },
      { h: '展开：为什么它比正则抠文本靠谱', html: '<p>早期做法是让模型输出特定格式文本，再用正则去抠工具名和参数。问题很明显：格式稍微一变就解析失败，模型加了句解释就崩。Function Calling 是模型<strong>原生输出结构化调用</strong>，可靠性高得多，并且支持一次返回多个调用（并行）。</p><p>但结构化不等于正确：参数仍然可能缺字段、类型错、编造不存在的枚举值。所以真正的工程点在于<strong>参数校验层</strong>：JSON Schema 校验、必填检查、取值范围与白名单，校验不过就把错误信息回填让模型重试，而不是直接执行。</p>' },
      { h: '场景与取舍', html: '<p>并行调用是性能关键：无依赖的调用可以一起发出去，减少往返次数；有依赖的必须串行，等上一个结果再决定下一个。反过来，工具描述写得含糊会让模型选错工具或漏填参数，<strong>工具描述本身就是提示词工程</strong>。</p><p>还有一个常被忽略的取舍：工具越多，schema 占的上下文越大、误选率越高。按任务类型动态加载工具子集，往往比一次给几十个工具效果更好。</p>' },
      { h: '高频追问', html: '<ul><li><strong>如何强制走某个工具？</strong> 用 tool_choice 指定具体工具；也可以设为 none 强制它先给用户回话。</li><li><strong>怎么防止它乱调？</strong> 权限在代码层做：只读/读写分级、高危操作人工审批、服务账号最小权限。</li><li><strong>模型幻觉出一个不存在的工具怎么办？</strong> 注册表里查不到就回填错误，绝不动态执行任意函数名。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「模型帮我调了接口」——执行主体错，后面权限设计就全错。</li><li>不做参数校验，直接把模型给的参数拼进 SQL 或 shell。</li><li>把 function calling 当成 agent 的全部，忽略规划、状态和停止条件。</li></ul>' }
    ],
    sourceHints: [
      { title: '2026 大厂 AI Agent 工程化面试 12 道真题', url: 'https://15386.cn/a/471652.html', note: '逐题拆解 function calling 四步链路，指出「模型只产指令、代码才执行」是最大坑' },
      { title: 'AI Agent 开发岗面经', url: 'http://www.sheratonhq.com/news/67970', note: '含「模型一定能正确调用工具吗、失败场景有哪些」' }
    ],
    refs: [
      { title: 'Microsoft Learn - How to use function calling', url: 'https://learn.microsoft.com/en-us/azure/ai-services/openai/how-to/function-calling', supports: '模型生成函数调用与结构化参数、由应用执行并返回结果的原文；三步流程；并行函数调用减少往返' }
    ]
  },
  {
    id: 'ai-tool-call-failure',
    title: '模型工具调用会怎么失败？怎么兜底？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:22',
    read: 6,
    hot: true,
    tags: ['工具调用', '容错', '工程化'],
    summary: '失败分四类：格式不对、参数不可用、该调不调/不该调乱调、结果塞不下。对策是四层：输出校验重试、参数 schema 校验、提示词与工具描述约束、结果截断加兜底。',
    sections: [
      { h: '30 秒速答', html: '<p>把失败分成四类，一类一策：</p><ul><li><strong>格式失败</strong>：没输出规定结构、夹杂自然语言 → 结构化输出 + JSON 解析失败重试。</li><li><strong>参数失败</strong>：缺字段、类型错、枚举编造 → schema 校验，错误回填让它补。</li><li><strong>决策失败</strong>：该调不调、不该调乱调、选错工具 → 工具描述写清用途与边界，给少样本示例。</li><li><strong>结果失败</strong>：工具超时、返回空、返回太大 → 超时与重试、空结果显式告知、截断加摘要。</li></ul><p>兜底顺序：能重试就重试 → 不能重试就降级（换成通用回答或转人工）→ 全程留日志。</p>' },
      { h: '展开：错误要回填，不要吞掉', html: '<p>关键设计点：把失败信息<strong>当 Observation 回填给模型</strong>，而不是在代码里静默吞掉。比如参数校验失败，回填「缺少 location 字段，必填」，模型下一轮大概率能补上；如果直接抛异常，这一轮就废了。</p><p>反过来，不能把底层异常原文直接抛给模型——里面有内部路径、SQL、堆栈，既浪费 token 又泄露信息。要做一层「对外错误语义」的映射。</p>' },
      { h: '场景与取舍', html: '<p>重试要有上限和退避，否则模型会在一个永远失败的工具上打转，直接变成死循环。写操作要加幂等：同一个请求重复执行不能产生两笔订单，通常用幂等键 + 唯一约束或乐观锁，而不是靠模型「记住别重复」。</p><p>读操作可以激进重试，写操作要谨慎——这条不对称是设计原则，不是实现细节。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么减少选错工具？</strong> 工具名和描述要能区分开，别有两个功能重叠的工具；必要时在描述里写「什么时候不要用我」。</li><li><strong>工具返回太长怎么办？</strong> 分页、字段裁剪、摘要，只把回答问题需要的字段回填。</li><li><strong>怎么发现工具在退化？</strong> 按工具统计调用成功率、参数校验失败率、平均耗时，异常上升就是提示词或工具改动出了问题。</li></ul>' },
      { h: '易错点', html: '<ul><li>用 try/except 吞掉工具异常，模型以为成功了继续往下编。</li><li>无限重试，没有退避和上限。</li><li>把原始堆栈回填给模型，既不安全又干扰推理。</li></ul>' }
    ],
    sourceHints: [
      { title: 'AI Agent 开发岗面经', url: 'http://www.sheratonhq.com/news/67970', note: '列出模型工具调用失败的五类场景与对应处理' },
      { title: 'Agent 开发岗面试实录', url: 'http://rexai.top/posts/2026-11-09-agent-interview', note: '给出 JSON 校验层、幂等键、最大轮次硬退出的具体做法' }
    ],
    refs: [
      { title: 'Microsoft Learn - How to use function calling', url: 'https://learn.microsoft.com/en-us/azure/ai-services/openai/how-to/function-calling', supports: 'tool_calls 结构与 tool_call_id 回填机制、并行调用、tool_choice 控制调用行为' },
      { title: 'OWASP - LLM01:2025 Prompt Injection', url: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/', supports: '输入输出过滤、定义并校验预期输出格式、最小权限与高危操作人工审批' }
    ]
  },
  {
    id: 'ai-mcp-what-is',
    title: 'MCP 是什么？解决什么问题？和 Function Calling、Skills 什么关系？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:21',
    read: 6,
    hot: true,
    tags: ['MCP', 'Function Calling', '协议'],
    summary: 'MCP 是模型上下文协议，解决「工具接入的标准化」：工具写一次、任何支持 MCP 的客户端都能发现并使用。它建立在 function calling 之上，不替代它。',
    sections: [
      { h: '30 秒速答', html: '<p>MCP（Model Context Protocol）是一个<strong>开放协议</strong>，用来把工具、资源和提示模板以统一方式暴露给 AI 应用。它解决的是 <strong>M×N 的集成问题</strong>：没有标准时，每个应用要为自己接的每个工具写一套适配；有了标准，工具封装成一个 server，任何兼容的 client 都能发现并调用。</p><p>和 function calling 的关系是<strong>分层而不是替代</strong>：function calling 是模型「输出调用意图」的能力；MCP 是这些能力「怎么被标准化地发现和连上」。模型仍然通过工具调用来请求执行。</p>' },
      { h: '展开：MCP 的三类原语与角色', html: '<p>官方架构里角色是 host / client / server：host 是 AI 应用（如 IDE、桌面客户端），它为每个 server 建一个 client，client 与 server 维持独立连接。协议分两层：数据层定义基于 JSON-RPC 的通信（能力与版本发现、tools/resources/prompts 等原语），传输层定义消息怎么走。</p><p>Server 侧提供三类东西：<strong>tools</strong>（可执行动作）、<strong>resources</strong>（可读上下文数据）、<strong>prompts</strong>（交互模板）。这也是它比 function calling 更完整的地方——不只是动作，还有数据和模板。</p>' },
      { h: '场景与取舍', html: '<p>什么时候值得上 MCP：同一个能力要被多个客户端复用（IDE、内部机器人、自研平台都要查同一个库）；工具数量和类型多到需要解耦维护；希望工具由专门团队维护、上层应用只做消费。</p><p>什么时候不必：单个应用调自家几个函数，直接 function calling 更简单、链路更短、少一层故障点。把「要不要协议」当成独立决策，别为了架构好看硬加一层。</p>' },
      { h: '高频追问', html: '<ul><li><strong>MCP 会取代 function calling 吗？</strong> 不会。MCP 的工具最终还是通过模型的工具调用被请求执行，只是发现和连接被标准化了。</li><li><strong>Skills 和 MCP 什么关系？</strong> 不在同一层：Skills 更像把「一组工具 + 流程 + 提示词」打包成可复用能力单元，MCP 负责标准化连接。</li><li><strong>安全上要注意什么？</strong> 暴露强能力必须做鉴权和权限分级，并且只信任已声明的 server；工具描述本身也可能被注入。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「MCP 就是标准化的 function calling」，把两者说成同一层。</li><li>只讲好处不讲多一层带来的延迟和运维成本。</li><li>接入第三方 server 不做权限控制，等于把内部系统裸奔。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MCP 面试全解析', url: 'http://www.sheratonhq.com/news/178408', note: '把「MCP 和 Function Calling 有什么区别」列为几乎每场必问' },
      { title: '2026 大厂 AI Agent 工程化面试 12 道真题', url: 'https://15386.cn/a/471652.html', note: '含 MCP 是什么、与 Skills/Function Calling 的协作关系' },
      { title: 'Agent 面试速成清单（MCP 技术社区）', url: 'https://mcp.csdn.net/6a2e2bce662f9a54cb7eafc5.html', note: '明确指出 MCP 不会取代 function calling，两者层级不同' }
    ],
    refs: [
      { title: 'MCP - Architecture overview（官方文档）', url: 'https://modelcontextprotocol.io/docs/learn/architecture', supports: 'host/client/server 角色划分；数据层基于 JSON-RPC；tools/resources/prompts 三类 server 原语；传输层 stdio 与 Streamable HTTP' },
      { title: 'Anthropic - Building effective agents', url: 'https://www.anthropic.com/engineering/building-effective-agents', supports: 'MCP 作为把第三方工具接入模型增强能力的一种实现方式' }
    ]
  },
  {
    id: 'ai-mcp-protocol-transport',
    title: 'MCP 基于什么协议？有哪几种传输方式？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:20',
    read: 5,
    hot: false,
    tags: ['MCP', 'JSON-RPC', '传输层'],
    summary: '数据层是 JSON-RPC 2.0；传输层两种：本地用 stdio（子进程管道，无网络开销），远程用 Streamable HTTP（POST + 可选 SSE 流式，支持标准 HTTP 鉴权）。',
    sections: [
      { h: '30 秒速答', html: '<p>MCP 分两层：</p><ul><li><strong>数据层</strong>：基于 <strong>JSON-RPC 2.0</strong>，定义消息结构、能力与版本发现、tools/resources/prompts 等原语。</li><li><strong>传输层</strong>：<strong>stdio</strong> 用于同机子进程通信（标准输入输出，无网络开销）；<strong>Streamable HTTP</strong> 用于远程（客户端到服务端用 HTTP POST，可选 SSE 做流式），支持 bearer token、API key 等标准 HTTP 鉴权，官方推荐用 OAuth 获取令牌。</li></ul><p>两层解耦的好处：同一套 JSON-RPC 消息格式，换传输方式不用改协议语义。</p>' },
      { h: '展开：为什么是这两个传输', html: '<p>stdio 的定位很实际：本地工具的 Server 由客户端以子进程方式拉起，读写标准输入输出即可，免部署、启停方便，适合本机文件和命令类工具。缺点是只能同机，不适合跨机器调用。</p><p>Streamable HTTP 解决远程场景：服务端独立部署，多个客户端共享；流式用于长任务持续输出进度。官方文档还提到远程场景要加鉴权，通常用 OAuth，让用户显式授权访问自己的数据。</p>' },
      { h: '场景与取舍', html: '<p>选型看部署形态：桌面端/IDE 插件接本地能力 → stdio；企业内部共享服务、多客户端复用 → Streamable HTTP。远程方案多出来的不只是部署，还有鉴权、多租户隔离、限流和审计，这些在本地模式里往往被跳过，但一旦暴露给网络就必须补上。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么不用纯 SSE？</strong> 官方现版本的传输是 Streamable HTTP，SSE 作为其可选的流式手段，而不是独立的旧式传输。</li><li><strong>stdio 模式怎么做权限？</strong> 靠进程本身的权限边界 + 工具级白名单，不能依赖网络鉴权。</li><li><strong>怎么做服务发现？</strong> 客户端通过协议层的能力与版本发现请求拿到 server 支持的能力与身份。</li></ul>' },
      { h: '易错点', html: '<ul><li>说 MCP 用 HTTP + SSE 就完了，漏掉 JSON-RPC 2.0 这一层。</li><li>把 stdio 当成「本地 HTTP」。</li><li>讲远程部署不提鉴权与多租户，安全性直接扣分。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MCP 面试全解析', url: 'http://www.sheratonhq.com/news/178408', note: '把「MCP 的传输方式有哪些」列为高频考点，讲 stdio 与 HTTP 流式' },
      { title: 'MCP / A2A / Function Calling 对比', url: 'https://www.masterclassbuddy.com/compare/mcp-a2a-function-calling', note: '提到本地常用 stdio、远程用 Streamable HTTP 并加 OAuth 鉴权' }
    ],
    refs: [
      { title: 'MCP - Architecture overview（官方文档）', url: 'https://modelcontextprotocol.io/docs/learn/architecture', supports: '数据层基于 JSON-RPC 2.0；stdio 用于同机进程通信、无网络开销；Streamable HTTP 用 POST 加可选 SSE，支持 HTTP 鉴权并推荐 OAuth' }
    ]
  },
  {
    id: 'ai-mcp-vs-a2a',
    title: 'MCP 和 A2A 有什么区别？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:19',
    read: 5,
    hot: false,
    tags: ['MCP', 'A2A', '协议'],
    summary: '连接的双方不同：MCP 连的是「Agent 与工具、数据」，A2A 连的是「Agent 与其他 Agent」。两者互补，真实架构里经常同时出现。',
    sections: [
      { h: '30 秒速答', html: '<p>官方 A2A 文档一句话讲清了分工：<strong>MCP 把 agent 连到工具和数据，A2A 把 agent 连到其他 agent</strong>，并明确「两个都用」。</p><p>所以不是替代关系：MCP 解决「我有什么能力可用」，A2A 解决「谁能帮我干活」。一个旅行 agent 用 MCP 接机票和酒店接口，用 A2A 把签证核查委派给合作方的 agent，这就是典型组合。</p>' },
      { h: '展开：各自解决什么', html: '<p><strong>MCP</strong> 的核心是工具接入标准化：一次封装 server，多个客户端可发现和消费，减少 M×N 适配。它假设调用方是 AI 应用，被调方是工具/数据源。</p><p><strong>A2A</strong> 的核心是<strong>跨 agent 互操作</strong>：不同平台、不同厂商构建的 agent 之间要能互相发现、委派任务、交换消息。官方强调的关键特性是「不透明」——协作时不需要共享内部记忆、工具或私有逻辑，这对跨组织场景很重要。</p>' },
      { h: '场景与取舍', html: '<p>单 agent 应用不需要 A2A，引进来只是多一层复杂度。真正需要 A2A 的是：企业内部有多个独立演进的 agent 系统要协作；跨组织、不能共享内部实现；在做 agent 平台或中间件，要兼容多厂商能力。</p><p>换来的代价是协调复杂度：任务边界、超时、幂等、鉴权都要在协议之上再约定一层，这些不会因为有了协议就自动消失。</p>' },
      { h: '高频追问', html: '<ul><li><strong>两者会冲突吗？</strong> 不会。它们连接的对象不同，可以同时出现在一个架构里。</li><li><strong>A2A 里 agent 怎么被发现？</strong> 通过发布自己的能力描述（Agent Card），声明技能、端点、支持的输入输出类型和鉴权要求。</li><li><strong>协议能解决协调问题吗？</strong> 只能解决「怎么通信」，解决不了「谁该负责、失败了谁重试」，后者是架构设计。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 MCP 和 A2A 当成竞争标准，二选一。</li><li>以为上了 A2A 就能自动多 agent 协作，忽略任务划分与失败处理。</li><li>把 A2A 说成「另一个工具调用协议」。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MCP / A2A / Function Calling 对比', url: 'https://www.masterclassbuddy.com/compare/mcp-a2a-function-calling', note: '把三者定位为「模型到代码、应用到工具、agent 到 agent」三个层次' },
      { title: 'Function Calling、MCP 与 A2A 概念辨析', url: 'https://www.hqwc.cn/a/1577014.html', note: '指出 MCP 与 A2A 连接对象不同，可同时出现在同一架构' }
    ],
    refs: [
      { title: 'A2A Protocol（官方站点）', url: 'https://a2a-protocol.org/latest/', supports: 'A2A 是 agent 间通信与互操作的开放协议；MCP 连工具与数据、A2A 连 agent，两者配合使用；跨平台互操作与不共享内部实现' }
    ]
  },
  {
    id: 'ai-memory-design',
    title: 'Agent 的记忆系统怎么设计？短期和长期怎么分？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:18',
    read: 6,
    hot: true,
    tags: ['记忆', '上下文工程', '架构'],
    summary: '按生命周期分：短期是当前会话的上下文，随会话结束可丢；长期是跨会话的事实与偏好，必须显式写入。设计的难点不在存，而在「写什么、什么时候写、什么时候读回来」。',
    sections: [
      { h: '30 秒速答', html: '<ul><li><strong>短期记忆</strong>：当前任务的对话与中间状态，作用域是单次会话/单条线程，用完即弃。</li><li><strong>长期记忆</strong>：跨会话的用户偏好、稳定事实、项目背景，需要显式写入策略和检索召回。</li></ul><p>两者不是同一种存储的两个分区，而是两套机制：短期靠上下文窗口管理（窗口、摘要、压缩），长期靠外部存储 + 检索。判断标准就一句：<strong>这条信息下次会话还需要吗</strong>。</p>' },
      { h: '展开：主流做法与学术原型', html: '<p>工程侧，LangGraph 把这件事拆得很清楚：<strong>checkpointer 按 thread 保存图状态</strong>，用于对话连续性、人工介入、时间旅行和容错，属于短期、线程内记忆；<strong>store 保存应用自定义数据</strong>，跨 thread 共享，用于用户偏好、事实和共享知识，属于长期记忆。多数应用两者都用。</p><p>学术侧的经典原型是 MemGPT：它借鉴操作系统的分层内存思想做<strong>虚拟上下文管理</strong>，在快慢存储之间搬运数据，让模型看起来拥有比窗口更大的记忆，并用中断来管理它和用户之间的控制流。</p>' },
      { h: '场景与取舍', html: '<p>写入策略比存储选型更重要，常见三种触发：用户显式要求（记住这个）、系统识别到高置信的稳定事实（反复出现的偏好）、任务结束时的结构化沉淀。最忌讳「什么都进长期记忆」——噪声进去以后，检索出来的东西反而干扰判断。</p><p>读取侧要克制：不是每次都把长期记忆全量注入，而是按当前任务检索少量相关条目，否则等于把上下文又塞满了。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么防止长期记忆污染？</strong> 写入队列 + 去重合并 + 置信度打分，并保留来源与时间，便于回溯和过期。</li><li><strong>记忆过期怎么办？</strong> 给条目设 TTL 或时效字段，读取时按时间衰减排序。</li><li><strong>和 RAG 什么关系？</strong> 长期记忆常用向量检索实现，但记忆强调「关于用户/任务的持续事实」，RAG 强调「外部知识库」，两者的写入策略不同。</li></ul>' },
      { h: '易错点', html: '<ul><li>把记忆等同于向量库，讲不出短期上下文怎么管。</li><li>只说存不说写：没有写入触发条件，记忆系统就是空的。</li><li>忽略删除与过期，记忆越积越脏。</li></ul>' }
    ],
    sourceHints: [
      { title: 'AI Agent 开发岗面经', url: 'http://www.sheratonhq.com/news/67970', note: '含「Memory 记忆系统有哪几种、怎么解决上下文膨胀」' },
      { title: '美团百度 Agent 方向面经深度解析', url: 'https://agent.csdn.net/6a81263a662f9a54cb9d56fc.html', note: '强调考的是上下文工程，重点是「谁写谁读谁删」' }
    ],
    refs: [
      { title: 'LangGraph - Persistence（官方文档）', url: 'https://docs.langchain.com/oss/python/langgraph/persistence', supports: 'checkpointer 保存线程内图状态用于短期记忆；store 保存跨线程长期记忆；两者适用范围对比' },
      { title: 'MemGPT: Towards LLMs as Operating Systems (arXiv 2310.08560)', url: 'https://arxiv.org/abs/2310.08560', supports: '虚拟上下文管理、借鉴操作系统分层内存、在快慢存储间搬运数据、用中断管理控制流' }
    ]
  },
  {
    id: 'ai-context-inflation',
    title: '长对话上下文无限膨胀怎么解决？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:17',
    read: 6,
    hot: true,
    tags: ['上下文工程', '压缩', 'Token'],
    summary: '四种手段按成本排序：滑动窗口、摘要压缩（compaction）、外部化记忆、子 agent 分担。根因是上下文是有限资源，token 越多召回越差，不是窗口越大越好。',
    sections: [
      { h: '30 秒速答', html: '<p>Anthropic 的说法很直接：<strong>上下文必须被当作有限资源，边际收益递减</strong>；模型有一个「注意力预算」，每多一个 token 就消耗一点。更糟的是 <strong>context rot</strong>：上下文越长，模型准确召回其中信息的能力越弱。</p><p>所以对策不是「换更大窗口」，而是四件事：滑动窗口保留最近 N 轮、<strong>compaction</strong>（接近上限时摘要后重开一个新窗口）、把细节写到窗口外的记忆、用子 agent 各管一段干净上下文。</p>' },
      { h: '展开：官方给的四种手法', html: '<ul><li><strong>Compaction</strong>：对话接近窗口上限时，把内容摘要，然后用摘要重新开一个新窗口继续。</li><li><strong>结构化笔记 / agentic memory</strong>：让 agent 定期把要点写到窗口外的持久存储，之后再按需拉回。</li><li><strong>子 agent 架构</strong>：不让一个 agent 扛整个项目状态，而是让专门的子 agent 用干净窗口处理聚焦任务。</li><li><strong>即时检索</strong>：只在上下文里保留轻量标识（文件路径、查询、链接），运行时用工具动态加载。</li></ul>' },
      { h: '场景与取舍', html: '<p>不是所有信息都值得压缩。摘要会丢细节，而有些细节恰恰是后面要用的（精确数字、用户明确说过的约束）。实践中的折中是<strong>分层</strong>：近期原文保留，中期摘要，远期只留索引，需要时再检索回原文。</p><p>另一个坑是顺序：论文《Lost in the Middle》发现，相关信息出现在长上下文的<strong>开头或结尾</strong>时表现最好，落在中间会显著下降。所以拼上下文时，最硬的证据放前面，别把关键信息埋在中间。</p>' },
      { h: '高频追问', html: '<ul><li><strong>滑动窗口怎么定 N？</strong> 看任务：多轮指代强的场景留长一点，否则按 token 预算倒推。</li><li><strong>摘要用什么模型？</strong> 可以用小模型压缩，但要点抽取质量要抽检，摘要错会一路错下去。</li><li><strong>怎么计量？</strong> 每轮统计 token 占用并设阈值触发压缩，不能等 API 报超长才处理。</li></ul>' },
      { h: '易错点', html: '<ul><li>以为「窗口大就不用管」，忽略 context rot 和成本。</li><li>只做截断不做摘要，把关键约束截掉了。</li><li>把全量历史每次都塞进去，延迟和费用双爆。</li></ul>' }
    ],
    sourceHints: [
      { title: 'AI Agent 开发岗面经', url: 'http://www.sheratonhq.com/news/67970', note: '列出滑动窗口、历史摘要、长记忆向量检索、token 计数截断四种手段' },
      { title: 'Agent 开发岗面试实录', url: 'http://rexai.top/posts/2026-11-09-agent-interview', note: '给出「保前 3 条后 3 条、中间压摘要」的具体做法' }
    ],
    refs: [
      { title: 'Anthropic - Effective context engineering for AI agents', url: 'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents', supports: '上下文是有限资源且边际收益递减；context rot；compaction、结构化笔记、子 agent、即时检索四种手法' },
      { title: 'Lost in the Middle (arXiv 2307.03172)', url: 'https://arxiv.org/abs/2307.03172', supports: '相关信息在开头或结尾时表现最好，在长上下文中间会显著下降' }
    ]
  },
  {
    id: 'ai-context-what-to-drop',
    title: '哪些上下文可以删，哪些绝不能删？怎么判断？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:16',
    read: 5,
    hot: false,
    tags: ['上下文工程', '压缩', '判断'],
    summary: '判断标准是「删了以后这一步还能不能做对」。可以删：重复的工具输出、已被结论替代的中间推理、过期状态。不能删：任务目标与硬约束、未完成的待办、安全与权限规则。',
    sections: [
      { h: '30 秒速答', html: '<p>用一句话做判据：<strong>删掉它，下一步决策会不会变错</strong>。会变错就不能删。</p><ul><li><strong>可以删/折叠</strong>：重复的工具返回、已被结论吸收的中间推理、已失效的临时状态、冗长的原始日志。</li><li><strong>绝不能删</strong>：任务目标与验收标准、用户明确说过的硬约束（预算、截止时间、禁止项）、未完成的待办与已完成清单、安全与权限规则。</li></ul>' },
      { h: '展开：为什么这几类不能删', html: '<p>长对话里最先被「忘掉」的往往正是开头说的约束——这跟位置效应吻合：论文发现相关信息落在长上下文中段时模型表现显著下降。所以「把约束放开头且不压缩」是有依据的工程选择，不是玄学。</p><p>工具输出是另一个极端：它体量大、重复率高、信噪比低，是最该被压缩的部分。常见做法是只保留结构化关键字段（ID、状态、数值），原文留在外部存储，需要时按引用再取。</p>' },
      { h: '场景与取舍', html: '<p>删和留之间还有第三种处理：<strong>折叠成引用</strong>。不删原文，但上下文里只放「已查询订单 A123，结果见日志 #7」，需要时用工具再取。这样既省 token 又不丢可追溯性，代价是多一次工具调用。</p><p>风险控制上还有一条：涉及权限、金额、对外发送的内容，宁可不删也不要用摘要替代原文，避免摘要丢失关键限定条件导致误操作。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么自动判断该删什么？</strong> 规则优先（类型、长度、是否已被引用），再用小模型判断「是否仍与当前子任务相关」，不要全靠模型自由裁量。</li><li><strong>摘要会不会引入错误？</strong> 会，所以摘要要可回溯：保留来源引用，关键数字不进摘要只保留原文。</li><li><strong>删错了怎么补救？</strong> 原文外置 + 索引，用工具按需取回，这是兜底。</li></ul>' },
      { h: '易错点', html: '<ul><li>按「先来后到」截断，把开头的约束截掉，留下大段无用工具输出。</li><li>把安全规则当普通文本一起压缩。</li><li>删了原文又不留索引，出问题无法复盘。</li></ul>' }
    ],
    sourceHints: [
      { title: '美团百度 Agent 方向面经深度解析', url: 'https://agent.csdn.net/6a81263a662f9a54cb9d56fc.html', note: '原题「哪些上下文可以删？哪些不能删？为什么？怎么判断？」' },
      { title: 'RAG 与 Agent 核心面试题详解', url: 'http://www.hqwc.cn/a/71215.html', note: '强调上下文窗口有限、要按相关性排序并给回答留空间' }
    ],
    refs: [
      { title: 'Anthropic - Effective context engineering for AI agents', url: 'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents', supports: '上下文是有限资源、注意力预算；结构化笔记与即时检索保留轻量标识再按需加载' },
      { title: 'Lost in the Middle (arXiv 2307.03172)', url: 'https://arxiv.org/abs/2307.03172', supports: '相关信息位于长上下文中部时性能显著下降，开头与结尾最好' }
    ]
  },
  {
    id: 'ai-multiturn-constraints',
    title: '多轮任务怎么记住关键约束，又不撑爆上下文？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:15',
    read: 5,
    hot: false,
    tags: ['多轮', '上下文工程', '记忆'],
    summary: '把「约束」从对话流里抽出来单独存：结构化字段（预算、目的地、截止时间）常驻，对话原文只留窗口。约束一旦进摘要就可能失真，所以不进摘要。',
    sections: [
      { h: '30 秒速答', html: '<p>核心思路是<strong>把约束和对话流分开</strong>：</p><ul><li>用户明确说过的<strong>结构化约束</strong>（预算、出发地、时间、禁止项）抽成字段，单独维护，每轮原样注入。</li><li>普通对话保留滑动窗口，接近水位时只对<strong>中间轮次</strong>做摘要。</li><li>长期偏好写进跨会话记忆，下次直接召回。</li></ul><p>一句话：约束走结构化，闲聊走摘要，历史走检索。</p>' },
      { h: '展开：为什么约束不能靠摘要', html: '<p>摘要是有损压缩，而约束恰恰是最不能失真的部分。「预算一万二」摘要成「预算一万左右」，后面所有推荐都会偏。更糟的是位置效应——约束通常在第一轮说，正好落在长上下文里最容易被忽略的位置。</p><p>所以工程上要把约束提升为<strong>独立状态</strong>：像任务状态机里的字段一样，写入时更新，注入时放在开头，且不参与压缩。这也符合上下文工程的原则：不是把所有东西塞进窗口，而是精心挑选每一轮该带什么。</p>' },
      { h: '场景与取舍', html: '<p>代价是多一套状态维护逻辑：要定义 schema、处理冲突（用户改主意了要覆盖）、做校验（预算和新需求是否矛盾）。收益是稳定性——用户说过的硬约束不会再「消失」。</p><p>另一个折中：把子任务拆出去并行跑（查机票、查酒店各自开子上下文），主 agent 只拿回结论，这样主上下文只增长摘要量级，不增长原始数据量。</p>' },
      { h: '高频追问', html: '<ul><li><strong>用户前后矛盾怎么办？</strong> 以最新明确表述为准，并把旧值标记为已废弃而不是删除，便于解释为什么改。</li><li><strong>怎么判断哪些算约束？</strong> 规则（数字+单位、时间表达、否定句）+ 小模型抽取，两者交叉校验。</li><li><strong>子任务结果要不要全量回填？</strong> 不要，只要结论和关键证据引用。</li></ul>' },
      { h: '易错点', html: '<ul><li>把约束混在对话历史里靠模型「自己记住」。</li><li>摘要时连约束一起压。</li><li>只讲压缩不讲检索，历史里其实还有可用信息。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Agent 开发岗面试实录', url: 'http://rexai.top/posts/2026-11-09-agent-interview', note: '原题「多轮订行程怎么记住预算和出发地又不撑爆上下文」' },
      { title: '美团百度 Agent 方向面经深度解析', url: 'https://agent.csdn.net/6a81263a662f9a54cb9d56fc.html', note: '长对话问题的四类症状与对应解法' }
    ],
    refs: [
      { title: 'Anthropic - Effective context engineering for AI agents', url: 'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents', supports: '上下文是需要精心挑选的有限资源；结构化笔记与压缩策略' }
    ]
  },
  {
    id: 'ai-rag-what-is',
    title: 'RAG 是什么？为什么需要？和微调怎么选？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:14',
    read: 6,
    hot: true,
    tags: ['RAG', '微调', '选型'],
    summary: 'RAG 是在生成前先检索外部知识并注入上下文，本质是把「参数记忆」和「非参数记忆」结合。知识要更新、要引用来源选 RAG；要改风格和任务能力才考虑微调。',
    sections: [
      { h: '30 秒速答', html: '<p>RAG（Retrieval-Augmented Generation）来自 2020 年的论文，定义很精确：<strong>把预训练的参数记忆（模型权重）和非参数记忆（外部索引）结合起来做生成</strong>，非参数部分是一个稠密向量索引，由神经检索器访问。</p><p>为什么需要：模型的知识在训练完成时就冻结了，且覆盖不到私有文档。RAG 在生成前先捞出相关片段塞进上下文，让模型基于事实回答，同时能给出处。和微调的区别一句话：<strong>RAG 换的是「能看到什么」，微调换的是「模型本身会什么」</strong>。</p>' },
      { h: '展开：为什么它能压幻觉', html: '<p>论文的动机写得清楚：大模型把事实知识存在参数里，但<strong>精确访问和操作知识的能力有限</strong>，而且在知识密集任务上落后于专用架构；此外「提供决策依据」和「更新世界知识」都是未解问题。RAG 正是针对这三点设计的。</p><p>落到工程上，RAG 的价值是四件事：知识可更新（换库即可）、成本远低于重训、答案可引用可核查、明显抑制幻觉。但它不是万能的——如果检索没召回对的片段，模型照样会编。</p>' },
      { h: '场景与取舍', html: '<p>选 RAG：知识频繁变化（政策、商品、内部文档）、需要引用来源、需要按权限隔离数据。选微调：要改输出风格和格式、要教特定任务的模式、要压缩提示长度。两者可以叠加：微调教「怎么说」，RAG 供「说什么」。</p><p>注意 RAG 的成本结构：Embedding 和检索单价低但量大，生成单价高但量小，算总账才知道钱花在哪。</p>' },
      { h: '高频追问', html: '<ul><li><strong>RAG 会取代长上下文吗？</strong> 不会。两者是互补：窗口再大也有 context rot，检索负责把最相关的少量内容放到最好的位置。</li><li><strong>RAG 等于 Agent 吗？</strong> 不等于，RAG 是检索增强方法，agent 可以用它。</li><li><strong>知识更新怎么办？</strong> 重新索引对应文档即可，不需要动模型。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 RAG 说成「把文档丢给向量库」就完了，讲不出参数/非参数记忆这层。</li><li>认为上了 RAG 就没有幻觉。</li><li>把 RAG 和微调当成对立方案，其实常常一起用。</li></ul>' }
    ],
    sourceHints: [
      { title: 'RAG 大厂面试题汇总', url: 'https://gitcode.csdn.net/69e75c5c0a2f6a37c5a15642.html', note: '含「RAG 是什么、为什么需要」以及字节/阿里/百度/腾讯的追问方式' },
      { title: 'RAG 大厂面试题汇总（2048 AI 社区）', url: 'https://2048ai.net/6a339b4c10ee7a33f27f54d2.html', note: '把 LLM 的知识截止、私有数据、幻觉三大缺陷作为动机' }
    ],
    refs: [
      { title: 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks (arXiv 2005.11401)', url: 'https://arxiv.org/abs/2005.11401', supports: 'RAG 结合参数记忆与非参数记忆；非参数记忆是稠密向量索引由神经检索器访问；动机是精确访问知识能力有限、来源可溯与知识更新是开放问题' }
    ]
  },
  {
    id: 'ai-rag-pipeline',
    title: 'RAG 的完整链路是什么？每一步的关键决策？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:13',
    read: 7,
    hot: true,
    tags: ['RAG', '链路', '工程化'],
    summary: '七步：文档解析 → 分块 → 向量化 → 检索 → 重排 → 拼装提示 → 生成。每步都有决策点，面试要讲决策而不是背步骤名。',
    sections: [
      { h: '30 秒速答', html: '<p>链路：<strong>文档处理 → 分块（Chunking）→ 向量化（Embedding）→ 检索（Retrieval）→ 重排（Rerank）→ 组提示（Prompt）→ 生成</strong>。</p><p>每步的决策点：解析要不要 OCR、表格怎么处理；块切多大、重叠多少、按不按语义边界；选什么 Embedding 模型、维度与语言是否匹配；纯向量还是混合检索、Top-K 取多少；要不要 Rerank、重排后取几条；提示里怎么约束「只能基于检索内容回答」；生成用哪个模型、温度多少。</p>' },
      { h: '展开：两个最容易被追问的环节', html: '<p><strong>检索</strong>：纯向量擅长语义相近，但对专有名词、编号、代码符号不敏感。所以工程上常见混合检索——向量召回加 BM25 关键词召回，两路结果合并。官方在 contextual retrieval 的报告里给了一个可引用的数字：把上下文嵌入与上下文 BM25 结合，检索失败率从 5.7% 降到 2.9%（降 49%）。</p><p><strong>重排</strong>：首轮为了快会召回几十条，真正相关的只有几条。直接全塞给模型又贵又吵，所以用一个更精确的排序模型重排后只留前几名。同一份报告里，加上重排后失败率进一步从 5.7% 降到 1.9%（降 67%）。</p>' },
      { h: '场景与取舍', html: '<p>链路的取舍本质是「召回率 vs 精度 vs 成本」的三方拉扯：Top-K 调大召回率高但噪声多、延迟高；Rerank 提精度但加一段延迟，轻量场景可以省掉；分块切细召回准但语义不完整，切粗语义完整但噪声大。</p><p>工程上还有个常被忽略的点：把「检索到什么」和「怎么用」分开评估。检索环节用命中率和 MRR 之类指标，生成环节才看答案质量，混在一起永远调不准。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么不让模型自己搜？</strong> 那就是 Agentic RAG 了，多轮检索更灵活但更贵更慢，适合复杂问题。</li><li><strong>索引怎么更新？</strong> 文档级增量重建 + 删除同步，别指望全量重跑。</li><li><strong>权限怎么隔离？</strong> 检索阶段就按用户权限过滤，不能等生成后再裁剪。</li></ul>' },
      { h: '易错点', html: '<ul><li>只背七个词，说不出任何一步的决策依据。</li><li>把 Rerank 当成必选，讲不出什么时候该省。</li><li>忽略解析环节，扫描件和表格没处理好，后面全白搭。</li></ul>' }
    ],
    sourceHints: [
      { title: 'RAG 大厂面试题汇总（2048 AI 社区）', url: 'https://2048ai.net/6a339b4c10ee7a33f27f54d2.html', note: '给出七步链路与每步关键决策点，强调面试不能只背步骤' },
      { title: 'RAG 面试连环六问', url: 'https://lcjm.cc/a/20241881', note: '按分块、embedding 选型、rerank 时机、上下文拼装展开' }
    ],
    refs: [
      { title: 'Anthropic - Introducing Contextual Retrieval', url: 'https://www.anthropic.com/news/contextual-retrieval', supports: '上下文嵌入使 Top-20 检索失败率 5.7%→3.7%（降 35%）；加 BM25 后 5.7%→2.9%（降 49%）；再加 Rerank 后 5.7%→1.9%（降 67%）' },
      { title: 'RAG 原始论文 (arXiv 2005.11401)', url: 'https://arxiv.org/abs/2005.11401', supports: '检索器 + 生成器的整体框架与参数/非参数记忆划分' }
    ]
  },
  {
    id: 'ai-rag-chunking',
    title: '分块（Chunking）怎么切？切大切小各有什么问题？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:12',
    read: 6,
    hot: true,
    tags: ['RAG', '分块', '检索'],
    summary: '切太细语义被拆散，切太粗噪声稀释信号。实践按语义边界切、加少量重叠，并给每块补一句「它在原文里是什么位置」的上下文，比死磕块大小更有效。',
    sections: [
      { h: '30 秒速答', html: '<p>两个失败方向要先说清：<strong>切太细</strong>——一个完整概念被拆成碎片，单块无法独立回答任何问题；<strong>切太粗</strong>——一块里塞了大量无关内容，向量被稀释，召回精度下降。</p><p>做法：按语义边界（标题、段落、列表）切，块大小通常控制在几百 token 量级，块间留少量重叠避免截断关键句；表格和代码单独处理，不要和正文混切。</p>' },
      { h: '展开：一个被低估的优化', html: '<p>Anthropic 的 contextual retrieval 报告指出了一个很实际的问题：块被切出来以后，脱离了原文语境，指代和背景信息都丢了。他们的做法是<strong>给每个块前置一段由模型生成的、说明它在整篇文档中位置的简短上下文</strong>（通常 50–100 token），再去做嵌入和建 BM25 索引。</p><p>效果有明确数字：仅加上下文嵌入，Top-20 检索失败率从 5.7% 降到 3.7%（降 35%）；上下文嵌入 + 上下文 BM25 降到 2.9%（降 49%）；再加 Rerank 降到 1.9%（降 67%）。代价是索引前要为每块跑一次模型，成本要算。</p>' },
      { h: '场景与取舍', html: '<p>块大小没有通用最优解，取决于内容形态和问题类型：FAQ 型短问答适合小块、精确匹配；制度文件、技术文档适合按章节中等块；代码库要按函数/类切，不能按字符数切。</p><p>评估方法比参数更值钱：把召回的块打印出来，人工看「这段能独立回答这个问题吗」，再对比不同块大小下的命中率曲线。这比盲目调参有效得多。</p>' },
      { h: '高频追问', html: '<ul><li><strong>重叠（overlap）设多少？</strong> 够覆盖一句话即可，太大等于重复索引、抬高成本。</li><li><strong>表格怎么处理？</strong> 单独成块并保留表头，或者转成结构化描述，别让嵌入模型去理解裸表格。</li><li><strong>小块召回、大块生成可以吗？</strong> 可以，用小块做匹配、返回时扩展到父块，兼顾精度与完整性。</li></ul>' },
      { h: '易错点', html: '<ul><li>只答「按固定长度切」，不提语义边界和重叠。</li><li>不看内容形态，一套参数打天下。</li><li>忽略「块脱离原文语境」这个根本问题。</li></ul>' }
    ],
    sourceHints: [
      { title: 'RAG 与 Agent 核心面试题详解', url: 'http://www.hqwc.cn/a/71215.html', note: '把分块策略列为 RAG 排查链路的第二环节，强调块能否独立回答问题' },
      { title: 'RAG 知识库答非所问？切片、召回、重排全拆解', url: 'https://a.71muke.com/announcement/2026084747', note: '给出 200–500 token 的常见区间与切片无绝对标准的说法' }
    ],
    refs: [
      { title: 'Anthropic - Introducing Contextual Retrieval', url: 'https://www.anthropic.com/news/contextual-retrieval', supports: '块边界、块大小与重叠会影响检索效果；为每块前置 50–100 token 的上下文再做嵌入与 BM25；三组失败率下降数字' }
    ]
  },
  {
    id: 'ai-hybrid-search-rerank',
    title: '为什么混合检索比纯向量好？Rerank 解决什么问题？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:11',
    read: 6,
    hot: true,
    tags: ['RAG', '混合检索', 'Rerank'],
    summary: '向量擅长语义相近，对专有名词、编号、代码符号不敏感；BM25 正好补这块。Rerank 解决的是「召回只保证相关候选在池子里，不保证排序对」。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>混合检索</strong>：向量召回按语义相似度找，但专有名词、精确编号、错误码、函数名这类「字面必须对上」的信息容易漏；BM25 关键词召回恰好擅长精确匹配。两路合并，覆盖两种查询形态。</p><p><strong>Rerank</strong>：首轮召回为了快，会捞几十条候选，真正相关的只有几条。重排用一个更精确的模型对这几十条打分排序，只把前几名交给生成。它解决的不是「有没有召回」，而是「排序对不对、噪声多不多」。</p>' },
      { h: '展开：有官方数字支撑', html: '<p>Anthropic 的 contextual retrieval 报告做了消融，可以直接背：</p><ul><li>纯上下文嵌入：失败率 5.7% → 3.7%（降 35%）</li><li>上下文嵌入 + 上下文 BM25（混合）：→ 2.9%（降 49%）</li><li>再加 Rerank：→ 1.9%（降 67%）</li></ul><p>结论很清楚：<strong>混合检索的增量大于单独优化嵌入，重排的增量又叠在混合之上</strong>。这也解释了为什么工程上常见的组合是「召回几十条 → 重排取前几条」。</p>' },
      { h: '场景与取舍', html: '<p>不是所有场景都要上全套。文档量小、查询以自然语言语义为主的轻量应用，纯向量就够；但只要涉及编号、型号、报错码、代码符号，混合检索几乎是必需的。</p><p>Rerank 的代价是延迟和成本：多一次模型推理，且候选越多越慢。取舍是「召回条数」和「重排条数」两个旋钮：召回太少重排没得选，召回太多延迟上来。常见做法是召回几十、重排留个位数。</p>' },
      { h: '高频追问', html: '<ul><li><strong>两路分数怎么合并？</strong> 用倒数排名融合（RRF）之类按名次合并的方式，比直接加权原始分数稳，因为两种分数量纲不同。</li><li><strong>Rerank 模型怎么选？</strong> 看语言与领域匹配度、最大输入长度、延迟预算，别只看榜单。</li><li><strong>什么时候可以省掉 Rerank？</strong> 召回已经足够准、且延迟敏感的场景，省掉就是省钱。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「向量检索最先进」就否定关键词检索。</li><li>把 Rerank 和向量检索混为一谈，讲不清它是第二阶段。</li><li>只讲效果不讲延迟成本。</li></ul>' }
    ],
    sourceHints: [
      { title: 'RAG 大厂面试题汇总', url: 'https://gitcode.csdn.net/69e75c5c0a2f6a37c5a15642.html', note: '含「混合检索为什么比纯向量好」「Rerank 解决什么问题」等追问题' },
      { title: 'RAG 面试连环六问', url: 'https://lcjm.cc/a/20241881', note: '指出纯向量对专有名词与精确编号容易搞混' }
    ],
    refs: [
      { title: 'Anthropic - Introducing Contextual Retrieval', url: 'https://www.anthropic.com/news/contextual-retrieval', supports: '嵌入与 BM25 结合的效果差异；加入 Rerank 后失败率进一步下降；三组具体数字' }
    ]
  },
  {
    id: 'ai-rag-debug',
    title: 'RAG 效果不好，怎么一步步排查？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:10',
    read: 6,
    hot: true,
    tags: ['RAG', '排查', '评估'],
    summary: '沿链路逐段找堵点：文档质量 → 分块 → 向量化 → 检索 → 重排 → 提示 → 生成。先判断是「没召回」还是「召回了没用」，这两类的修法完全不同。',
    sections: [
      { h: '30 秒速答', html: '<p>不要一上来就换向量库或换模型。按链路顺序查：</p><ol><li><strong>文档</strong>：扫描件 OCR 准不准？表格、代码块有没有被正确处理？源文档本身就缺答案吗？</li><li><strong>分块</strong>：关键信息是否被切断？块是否过大导致稀释？把召回的块打印出来，人工判断「这段能独立回答吗」。</li><li><strong>向量化</strong>：模型与语言/领域是否匹配？查询短、文档长造成的非对称有没有处理？</li><li><strong>检索</strong>：Top-K 合理吗？要不要上混合检索？对比不同 K 下的命中率曲线。</li><li><strong>重排</strong>：加了 Rerank 有没有提升？</li><li><strong>提示</strong>：有没有明确要求「只基于检索内容回答、不足则拒答」？</li></ol>' },
      { h: '展开：先分类再修', html: '<p>最有效的分流问题是：<strong>正确内容到底有没有被召回</strong>。</p><p>没有召回 → 检索问题：调分块、换嵌入、加混合检索、放开 Top-K。<br>召回了但答偏了 → 生成问题：改提示约束、调整上下文顺序与长度、换生成模型。</p><p>这一步不分清，就会出现「明明知识库里有，它却胡说」和「调了半天提示还是答非所问」两种无效努力。</p>' },
      { h: '场景与取舍', html: '<p>抽样是性价比最高的手段：随机抽二三十条失败 query，人工看源文档、召回块、最终答案三段。看完基本就能定位在哪一环，比盯指标快得多。</p><p>指标要分环节建：检索侧看命中率、MRR；生成侧看忠实度（答案是否被检索内容支撑）和相关性。混在一起看会互相掩盖。上线后还要持续采样，因为文档和查询分布都在变。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么判断是文档覆盖不足？</strong> 人工看源文档能不能回答；不能，就是知识库缺内容，跟检索无关。</li><li><strong>上下文太长会不会反而变差？</strong> 会，相关信息落在长上下文中部时模型表现显著下降，要做裁剪和排序。</li><li><strong>上线后怎么监控？</strong> 记录 query、召回 id、引用命中、用户反馈，按周抽样复盘。</li></ul>' },
      { h: '易错点', html: '<ul><li>直接归因「向量库不行」或「模型太差」。</li><li>没有抽样，只凭感觉调参。</li><li>只优化检索不管提示，召回了正确内容却被模型忽略。</li></ul>' }
    ],
    sourceHints: [
      { title: 'RAG 与 Agent 核心面试题详解', url: 'http://www.hqwc.cn/a/71215.html', note: '原题「RAG 检索效果不好，怎么一步步排查和优化」，给出四步排查法' },
      { title: 'RAG 面试连环六问', url: 'https://lcjm.cc/a/20241881', note: '把「召回不准」和「忠实度问题」分开归因' }
    ],
    refs: [
      { title: 'Anthropic - Introducing Contextual Retrieval', url: 'https://www.anthropic.com/news/contextual-retrieval', supports: '块边界/大小/重叠影响检索效果；混合检索与重排的量化收益可用于判断优化空间' },
      { title: 'Lost in the Middle (arXiv 2307.03172)', url: 'https://arxiv.org/abs/2307.03172', supports: '相关信息位于长上下文中部时性能显著下降' }
    ]
  },
  {
    id: 'ai-rag-hallucination',
    title: 'RAG 的幻觉怎么归因？召回不准和忠实度问题怎么区分？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:09',
    read: 6,
    hot: true,
    tags: ['RAG', '幻觉', '评估'],
    summary: '先分两类：检索没召回到正确内容（召回问题），或召回了但模型没照着写（忠实度问题）。前者调检索，后者调提示、上下文组织或换模型，修法完全不通用。',
    sections: [
      { h: '30 秒速答', html: '<p>归因两步走：</p><ol><li><strong>看正确内容有没有被召回</strong>。没召回 → 检索问题（分块、嵌入、混合检索、Top-K）。</li><li><strong>召回了但答案不支持</strong> → 忠实度问题（提示没约束、上下文太长被忽略、模型偏好先验知识、问题本身超出材料）。</li></ol><p>一句话：<strong>召回问题改检索，忠实度问题改生成</strong>，两者混着调就是碰运气。</p>' },
      { h: '展开：忠实度的三种典型成因', html: '<ul><li><strong>没约束</strong>：提示里没写「只基于给定材料回答，材料不足就明说」，模型自然倾向用参数里的旧知识补。</li><li><strong>被淹没</strong>：检索内容过长或关键证据位置靠中间，模型没抓住。论文已证明长上下文中部信息容易被忽略。</li><li><strong>材料本身冲突</strong>：检索到互相矛盾的片段，模型只能挑一个或强行合并。</li></ul><p>对应解法：明确拒答规则、压缩并重排上下文（关键证据放前）、对冲突内容做去重与版本标注。</p>' },
      { h: '场景与取舍', html: '<p>要接受一个现实：RAG 不能消灭幻觉，只能压低。能做的还有证据链——要求输出引用片段编号，答案里每个关键结论都能对回原文。这既方便核查，也能在出问题时快速定位是召回错还是生成错。</p><p>另一个取舍是「宁可拒答也不编」。业务能接受拒答的场景（医疗、法务、财务）应该把拒答做成显式能力；不能接受拒答的场景，则要准备兜底话术和转人工路径。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么量化忠实度？</strong> 用「答案是否被检索内容支撑」做判定，可以规则 + 模型评审结合，但评审模型本身有偏差，需人工抽检校准。</li><li><strong>引用能防幻觉吗？</strong> 能提高可核查性，但模型也可能给错引用，要校验引用片段与结论的对应关系。</li><li><strong>多轮追问时幻觉变多怎么办？</strong> 每轮重新检索，不要把上一轮的答案当事实继续叠加。</li></ul>' },
      { h: '易错点', html: '<ul><li>把所有幻觉都归因于模型，不去看召回结果。</li><li>只加一句「不要编造」，没有拒答与引用机制。</li><li>把检索内容无脑全塞，反而让关键证据被淹没。</li></ul>' }
    ],
    sourceHints: [
      { title: 'RAG 面试连环六问', url: 'https://lcjm.cc/a/20241881', note: '明确区分召回不准与忠实度问题，指出前者调检索、后者调提示或换模型' },
      { title: 'RAG 大厂面试题汇总', url: 'https://gitcode.csdn.net/69e75c5c0a2f6a37c5a15642.html', note: '含幻觉处理策略与系统设计追问' }
    ],
    refs: [
      { title: 'Retrieval-Augmented Generation (arXiv 2005.11401)', url: 'https://arxiv.org/abs/2005.11401', supports: 'RAG 的动机之一就是提供决策依据与缓解知识密集任务上的表现不足' },
      { title: 'Lost in the Middle (arXiv 2307.03172)', url: 'https://arxiv.org/abs/2307.03172', supports: '长上下文中间位置的信息容易被忽略，可解释「召回了却没用上」' }
    ]
  },
  {
    id: 'ai-multi-agent-tradeoff',
    title: '多 Agent 架构怎么设计？为什么多 Agent 不一定更好？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:08',
    read: 7,
    hot: true,
    tags: ['多 Agent', '架构', '成本'],
    summary: '多 Agent 的收益来自并行和上下文隔离，代价是 token 暴涨与协调复杂度。官方数据：agent 约 4 倍、多 agent 约 15 倍于普通对话的 token。适合宽搜型任务，不适合强依赖、需共享上下文的任务。',
    sections: [
      { h: '30 秒速答', html: '<p>设计上通常三件套：<strong>主 agent 负责规划与汇总</strong>，<strong>子 agent 各自拿干净上下文并行干活</strong>，<strong>协议负责通信</strong>（内部直接调用，跨系统可用 A2A 这类标准）。</p><p>为什么不一定更好：协调复杂度、上下文同步成本、错误传播都会显著上升。Anthropic 的数据很直白：<strong>agent 大约用掉普通对话 4 倍的 token，多 agent 系统大约 15 倍</strong>。所以只有当任务价值足够高、且能真正并行时，这笔账才算得过来。</p>' },
      { h: '展开：官方为什么说它有效', html: '<p>他们的说法是：搜索的本质是压缩，子 agent 用各自独立的上下文窗口并行探索不同侧面，再把最重要的 token 压回给主 agent；同时每个子 agent 有独立的工具、提示和探索轨迹，<strong>减少路径依赖</strong>。</p><p>效果上，他们报告多 agent 系统（Opus 4 做主 agent + Sonnet 4 做子 agent）在内部研究评测上比单 agent Opus 4 高 <strong>90.2%</strong>。而归因分析显示：在 BrowseComp 上，<strong>token 使用量本身就解释了 80% 的性能方差</strong>，另外两个因素是工具调用次数和模型选择。翻译成人话：多 agent 主要是靠「花更多 token 换更强探索」。</p>' },
      { h: '场景与取舍', html: '<p>适合：宽搜型任务（同时追多条独立线索）、信息量超过单窗口、要接大量复杂工具。不适合：需要所有 agent 共享同一份上下文、agent 之间强依赖、实时协同——官方明确说多数编码任务的真正可并行部分比研究少，且模型目前还不擅长实时协调与委派。</p><p>所以先问一句：这个任务能不能拆成互不依赖的子问题？不能，就别上多 agent。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么防止子 agent 泛滥？</strong> 把投入规则写进提示词：简单事实查找 1 个 agent、若干次工具调用；复杂研究才用十来个子 agent 并明确分工。</li><li><strong>模型之间怎么通信？</strong> 内部用结构化结果回传；跨团队/跨厂商用 A2A，且不暴露内部实现。</li><li><strong>错误怎么不放大？</strong> 子 agent 结果要校验再采信，主 agent 做交叉核对，关键结论要求给出来源。</li></ul>' },
      { h: '易错点', html: '<ul><li>把多 agent 当银弹，不谈 token 与协调成本。</li><li>只讲角色分工，不讲失败模式（循环、跑偏、越权、上下文膨胀）。</li><li>对强依赖任务硬上多 agent，结果比单 agent 更差。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Anthropic 多 Agent 研究系统（被大量面经引用）', url: 'https://www.anthropic.com/engineering/multi-agent-research-system', note: '官方给出 4x/15x token 与 90.2% 提升等可引用数据' },
      { title: 'Agent 面试速成清单', url: 'https://mcp.csdn.net/6a2e2bce662f9a54cb7eafc5.html', note: '含「多 Agent 为什么不一定更好」的标准答法' }
    ],
    refs: [
      { title: 'Anthropic - How we built our multi-agent research system', url: 'https://www.anthropic.com/engineering/multi-agent-research-system', supports: '子 agent 用独立窗口并行压缩信息、减少路径依赖；agent 约 4x、多 agent 约 15x token；内部评测提升 90.2%；token 使用解释 80% 性能方差；强共享上下文/强依赖任务不适合多 agent' }
    ]
  },
  {
    id: 'ai-multi-agent-deadlock',
    title: '多个 Agent 组队怎么防止互相耗着卡死？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:07',
    read: 6,
    hot: false,
    tags: ['多 Agent', '协作', '稳定性'],
    summary: '三类卡死：互相等待、来回踢皮球、无限补充。解法是把「谁负责、几轮内交付、失败怎么办」写成显式契约，再配超时、轮次上限、仲裁降级。',
    sections: [
      { h: '30 秒速答', html: '<p>卡死的典型形态：</p><ul><li><strong>互相等待</strong>：A 等 B 的输出，B 等 A 的输入。</li><li><strong>乒乓球</strong>：A 说 B 先做，B 说 A 先做，来回几轮没有产出。</li><li><strong>无限补充</strong>：审核 agent 一直提修改意见，执行 agent 一直改，永远不收敛。</li></ul><p>解法：显式任务契约（谁负责、产出格式、几轮内交付）+ 每步超时 + 全局轮次上限 + 仲裁者/降级路径。协议只解决通信，收敛要靠架构设计。</p>' },
      { h: '展开：把约束写进状态与提示', html: '<p>用状态机来编排时，状态里要带<strong>重试次数、当前负责人、截止条件</strong>。节点写状态时保证只有一个写者、其余先读后写，避免并发覆盖。一旦重试次数越界，走错误边或交给仲裁节点，而不是继续循环。</p><p>Anthropic 在多 agent 系统里踩过的坑很典型：早期版本会为简单问题生成几十个子 agent、互相用过多更新干扰对方。他们的解法不是加更多 if-else，而是把<strong>投入规则写进提示词</strong>（简单查证用 1 个 agent、复杂研究才用十来个并明确分工），并强调这种系统有涌现行为——主 agent 的小改动会不可预期地改变子 agent 行为，所以需要可观测性和紧反馈。</p>' },
      { h: '场景与取舍', html: '<p>串行流水线最稳但慢；并行最快但需要独立子任务；自由对话式最灵活但最容易跑偏。生产上通常选前两种，把「自由协作」限制在很小的范围内。</p><p>另一个取舍是「让谁兜底」：仲裁 agent 会增加成本，但没有仲裁时一旦分歧就卡死。折中是给仲裁一个很窄的职责——只判「继续/降级/转人工」，不让它重新做任务。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么检测乒乓？</strong> 记录每条消息的来源与内容指纹，连续出现同一对 agent 的相同往返就判定为乒乓。</li><li><strong>超时怎么定？</strong> 按子任务历史 P95 定，超过就降级，不要所有节点一个值。</li><li><strong>多个 agent 改同一份状态怎么办？</strong> 单写者或加锁，列表字段用合并策略（append/merge），别让后写覆盖先写。</li></ul>' },
      { h: '易错点', html: '<ul><li>只答「加个最大轮次」，不区分三类卡死，也不讲仲裁。</li><li>让 agent 自由对话却不设 termination 条件。</li><li>忽略消息上下文膨胀：来回几轮后每个 agent 的窗口都塞满了。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Agent 开发岗面试实录', url: 'http://rexai.top/posts/2026-11-09-agent-interview', note: '原题「多个 Agent 组队怎么防它们把流程卡死」，给出状态机 + 锁 + 仲裁降级' },
      { title: '美团百度 Agent 方向面经深度解析', url: 'https://agent.csdn.net/6a81263a662f9a54cb9d56fc.html', note: '节点异常分类与错误边处理' }
    ],
    refs: [
      { title: 'Anthropic - How we built our multi-agent research system', url: 'https://www.anthropic.com/engineering/multi-agent-research-system', supports: '早期系统为简单查询生成 50 个子 agent、互相干扰；用提示词中的投入规则约束；多 agent 有涌现行为，需要可观测性与紧反馈' },
      { title: 'LangGraph - Overview（官方文档）', url: 'https://docs.langchain.com/oss/python/langgraph/overview', supports: '以共享状态 + 节点 + 边定义工作流，可混用确定性步骤与模型驱动步骤' }
    ]
  },
  {
    id: 'ai-framework-selection',
    title: 'LangChain、LangGraph、AutoGen、CrewAI 怎么选？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:06',
    read: 6,
    hot: true,
    tags: ['LangChain', 'LangGraph', '框架选型'],
    summary: '先看你要什么：现成组件和集成选 LangChain，要显式控制状态与控制流选 LangGraph，多角色对话式协作看 AutoGen，角色任务分配型自动化看 CrewAI。',
    sections: [
      { h: '30 秒速答', html: '<p>官方对 LangChain 家族的分工写得很清楚：<strong>LangChain 是 agent 框架</strong>（模型、工具、agent 循环的抽象与集成）；<strong>LangGraph 是编排运行时</strong>（持久化执行、流式、人工介入、状态持久化），它的定位是「低层编排框架与运行时，面向长时间运行、有状态的 agent」，<strong>不规定提示词和 agent 架构</strong>；LangSmith 负责追踪、评估与部署。</p><p>所以选型第一问不是「哪个火」，而是<strong>你要不要自己掌控状态与控制流</strong>。要，选 LangGraph；只要现成积木，选 LangChain 的高层 agent 封装。</p>' },
      { h: '展开：LangGraph 到底强在哪', html: '<p>关键在三个能力，都是「可控性」而不是「更简单」：</p><ul><li><strong>持久化执行</strong>：checkpointer 按线程保存状态，失败或暂停后能恢复。</li><li><strong>人工介入</strong>：可以暂停执行、检查甚至修改状态再继续。</li><li><strong>确定性与模型驱动混编</strong>：同一个图里既有手写节点，也有模型决策节点。</li></ul><p>这三点正是「黑盒式 agent 循环」缺的：中间步骤不可干预、不能暂停回退、复杂分支难写。</p>' },
      { h: '场景与取舍', html: '<p>LangGraph 的代价是你要自己设计状态 schema、节点边界和边条件，前期投入更高。适合流程复杂、需要断点恢复和人工审批的生产系统。</p><p>AutoGen 一类对话式多 agent 框架上手快、角色协作自然，适合原型和研究探索，但收敛性和可控性要额外做。CrewAI 以角色和任务分配为核心，贴近业务视角，适合流程相对固定的自动化。选型时讲清「你的真实使用经历 + 失败点」比背对比表更有说服力。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么不直接用 LangChain？</strong> 因为它更偏组件集合；当你需要显式状态、条件边、断点恢复时，需要 LangGraph 这一层运行时。</li><li><strong>能混用吗？</strong> 能。LangGraph 不依赖 LangChain，但常用它的模型与工具集成。</li><li><strong>选型看哪两点？</strong> 是否需要持久化恢复；是否需要多人或系统并行控制。</li></ul>' },
      { h: '易错点', html: '<ul><li>只报框架名和优缺点表，说不出自己的判断依据。</li><li>把 LangGraph 说成「更简单的 LangChain」，忽略它其实是更低层的运行时。</li><li>忽略状态 schema 设计的长期成本——早期随便定，后期加节点会很痛。</li></ul>' }
    ],
    sourceHints: [
      { title: 'AI Agent 开发岗面经', url: 'http://www.sheratonhq.com/news/67970', note: '把框架相关列为「重灾区」，含 LangGraph 相比旧 AgentExecutor 好在哪' },
      { title: '2026 大模型智能体面试指南', url: 'https://blog.csdn.net/weixin_30558697/article/details/168503174', note: '给出 LangGraph/AutoGen/CrewAI 的对比框架与适用场景' }
    ],
    refs: [
      { title: 'LangGraph - Overview（官方文档）', url: 'https://docs.langchain.com/oss/python/langgraph/overview', supports: 'LangGraph 是面向长时间运行、有状态 agent 的低层编排框架与运行时；以共享状态/节点/边定义工作流；不规定提示词与 agent 架构；提供持久化执行、流式、人工介入' },
      { title: 'LangGraph - Persistence（官方文档）', url: 'https://docs.langchain.com/oss/python/langgraph/persistence', supports: 'checkpointer 与 store 的分工（线程内状态 vs 跨线程数据）' }
    ]
  },
  {
    id: 'ai-langgraph-state',
    title: 'LangGraph 的 state 和 checkpoint 怎么存、怎么恢复？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:05',
    read: 6,
    hot: false,
    tags: ['LangGraph', '状态', '持久化'],
    summary: 'state 是图里所有节点共享的状态；checkpoint 是每一步之后的状态快照，按 thread_id 归属。开发用内存 saver，生产用 Postgres/SQLite；跨会话数据放 store，不放 checkpoint。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>state</strong>：节点之间共享的状态对象，节点读写它，图沿着边流转。</p><p><strong>checkpoint</strong>：官方说法是「把某个线程的图状态以检查点形式持久化」，用于对话连续性、人工介入、时间旅行和容错。<strong>恢复</strong>就是带着同一个 <code>thread_id</code> 继续跑，或从指定 checkpoint 继续。</p><p>两个易混点：checkpoint 是<strong>线程内</strong>的短期记忆；跨线程的用户偏好、事实要放 <strong>store</strong>。</p>' },
      { h: '展开：选型与坑', html: '<p>官方对存储选型有明确提醒：<code>MemorySaver</code> / <code>InMemorySaver</code> 存在内存里，<strong>进程重启就全丢</strong>，只能开发用；生产要换持久化实现，比如 Postgres 或 SQLite。</p><p>还有两个很实际的坑：① <code>thread_id</code> 有长度限制（Postgres 实现里是有限长度列），太长会报数据库错误，用 UUID 或哈希；② 长对话下 checkpoint 会无限增长，抬高延迟和存储成本，要定期裁剪或设保留策略。</p>' },
      { h: '场景与取舍', html: '<p>把什么放进 state 是设计核心：放对话消息、工具返回摘要、任务进度这类<strong>每步都需要的薄状态</strong>；巨型工具输出不要整段进 state，否则每次 checkpoint 都在复制它——用「引用 ID + 外部存储」。</p><p>列表型字段要考虑并发写：用 append/merge 这类 reducer 而不是覆盖，否则并行节点会互相覆盖。字段名一旦上线就尽量不改，需要改就做版本兼容和默认值。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么恢复一次失败的运行？</strong> 用同一 thread_id 拉起，从最新 checkpoint 继续；也可以指定历史 checkpoint 做时间旅行式重放。</li><li><strong>checkpoint 越来越大怎么办？</strong> TTL、只留最近 N 个、合并成里程碑检查点，同时压缩上下文。</li><li><strong>多实例部署要注意什么？</strong> thread_id 与 checkpoint 存储必须一致，否则两个 worker 各写各的。</li></ul>' },
      { h: '易错点', html: '<ul><li>生产环境用内存 saver，重启丢状态。</li><li>把大对象塞进 state，checkpoint 体积爆炸。</li><li>把跨会话记忆塞进 checkpoint，换个会话就读不到。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Agent / LLM 方向面经整理', url: 'https://devpress.csdn.net/xclaw/6a80223310ee7a33f29b4e1d.html', note: '含 checkpoint 怎么存、怎么恢复、长跑 checkpoint 增长怎么办' },
      { title: '美团百度 Agent 方向面经深度解析', url: 'https://agent.csdn.net/6a81263a662f9a54cb9d56fc.html', note: '讨论 state schema、reducer、大对象外置与版本兼容' }
    ],
    refs: [
      { title: 'LangGraph - Persistence（官方文档）', url: 'https://docs.langchain.com/oss/python/langgraph/persistence', supports: 'checkpointer 持久化线程图状态用于短期记忆；MemorySaver 重启即丢需换持久化实现；checkpoint 无限增长需裁剪；thread_id 长度限制' }
    ]
  },
  {
    id: 'ai-agent-security',
    title: 'Agent 要查业务库，怎么防它乱删表或泄露敏感数据？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:04',
    read: 6,
    hot: true,
    tags: ['安全', '权限', 'Prompt Injection'],
    summary: '三条铁律：模型绝不直连数据库，全部封装成工具；权限在代码层做最小化与分级；高危操作人工审批。外加防注入：外部内容一律当不可信数据。',
    sections: [
      { h: '30 秒速答', html: '<ul><li><strong>不直连</strong>：模型只能调预定义工具，工具内部用自己的服务账号和受限 SQL，模型永远拿不到连接串。</li><li><strong>最小权限</strong>：只读账号、只开需要的表或视图、字段级脱敏；写操作单独通道。</li><li><strong>分级审批</strong>：删除、批量更新、导出这类高危动作必须人工确认后才执行。</li><li><strong>防注入</strong>：检索到的文档、网页、用户上传文件都可能是攻击载荷，按不可信内容隔离处理。</li></ul>' },
      { h: '展开：为什么 prompt 层防不住', html: '<p>OWASP 的 LLM01 讲得很直接：prompt injection 发生在模型处理提示的方式上，攻击者可以<strong>直接注入</strong>（用户输入改变行为），也可以<strong>间接注入</strong>（模型读取网页、文件等外部内容时被其中的指令劫持）。而且官方明确说：<strong>RAG 和微调都不能完全缓解这类漏洞</strong>，也别指望有万无一失的防护。</p><p>所以他们给的缓解措施全在系统层：约束模型行为与输出格式、输入输出过滤、<strong>最小权限与特权控制</strong>、<strong>高危操作要求人工审批</strong>、隔离并标注不可信内容、定期对抗测试。</p>' },
      { h: '场景与取舍', html: '<p>落地时按「影响面」分级而不是按「操作类型」：读公开数据、读用户自己的数据、读他人数据、写自己的数据、写他人数据、删除——每级一套权限与审批策略。这样即使模型被骗，损失也被限制在当前级别。</p><p>另一个必须做的：审计日志。记录谁、什么时候、通过哪个工具、改了什么，事后可追溯。没有审计，出了事连范围都圈不出来。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么防它把整表导出去？</strong> 工具层限制返回行数与字段，导出必须走审批通道，异常大批量直接拦。</li><li><strong>脱敏在哪做？</strong> 在工具返回前做，不要指望模型自己遮。</li><li><strong>怎么测试防护是否有效？</strong> 定期做对抗测试，把模型当不可信用户来打自己的系统。</li></ul>' },
      { h: '易错点', html: '<ul><li>以为在提示词里写「不要删数据」就够了。</li><li>给 agent 一个高权限数据库账号图省事。</li><li>只防直接注入，忽略文档、网页这类间接注入入口。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Agent 开发岗面试实录', url: 'http://rexai.top/posts/2026-11-09-agent-interview', note: '原题「Agent 要查业务数据库怎么防止乱删表和泄露敏感信息」' },
      { title: '2026 大厂 AI Agent 工程化面试 12 道真题', url: 'https://15386.cn/a/471652.html', note: '强调工具权限分级与审计日志' }
    ],
    refs: [
      { title: 'OWASP - LLM01:2025 Prompt Injection', url: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/', supports: '直接注入与间接注入的定义；RAG 与微调不能完全缓解；缓解措施包括约束行为、校验输出格式、输入输出过滤、最小权限、高危操作人工审批、隔离不可信内容、对抗测试' }
    ]
  },
  {
    id: 'ai-agent-cost-latency',
    title: 'Agent 的 Token 成本和延迟怎么优化？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:03',
    read: 6,
    hot: true,
    tags: ['成本', '延迟', '优化'],
    summary: '六个抓手按性价比排：砍工具集、能 workflow 就不上 agent、压缩上下文、模型路由、缓存、并行化。先量再优，别凭感觉调。',
    sections: [
      { h: '30 秒速答', html: '<ol><li><strong>砍工具集</strong>：只给真正需要的工具，按任务动态加载子集，工具描述本身很占 token。</li><li><strong>降复杂度</strong>：固定路径的用 workflow 替 agent；能一次检索答完的不要多轮。</li><li><strong>压上下文</strong>：滑动窗口、摘要、工具结果截断、只留关键字段。</li><li><strong>模型路由</strong>：简单子任务用小模型，复杂推理才上大模型。</li><li><strong>缓存</strong>：稳定的长前缀用 prompt caching，相同参数的工具结果缓存。</li><li><strong>并行化</strong>：无依赖的工具调用并发，减少往返次数。</li></ol>' },
      { h: '展开：缓存到底省多少', html: '<p>Anthropic 的 prompt caching 是这块最可引用的数据：缓存频繁使用的上下文后，<strong>长提示的成本最多降低 90%，延迟最多降低 85%</strong>。定价机制是：写入缓存比基础输入价高 25%，命中缓存只按基础输入价的 10% 计费。</p><p>所以他们列出的适用场景很贴 agent：多轮工具调用、长指令集、把整本文档放进提示、代码库问答。对 agent 来说，系统提示 + 工具定义 + 长期背景正好是稳定前缀，缓存收益最大。</p>' },
      { h: '场景与取舍', html: '<p>成本结构要看清楚：Embedding 和重排单价低但调用量大，生成单价高但次数少，多 agent 又把 token 放大一个量级（官方数据：agent 约 4 倍、多 agent 约 15 倍于普通对话）。所以优化优先级不是「省 token 数量」，而是「省贵的 token」。</p><p>延迟上要区分首 token 时间和总时长：流式改善的是体感，不减少总计算。真正降总时长靠减少往返（并行工具调用）和减少步数。</p>' },
      { h: '高频追问', html: '<ul><li><strong>缓存会不会失效？</strong> 会，前缀一变就失效，所以要把稳定内容放前面、易变内容放后面。</li><li><strong>怎么定位成本大头？</strong> 按环节和按工具统计 token，通常工具返回和系统提示各占一大块。</li><li><strong>降本会不会降质？</strong> 会，必须配评估集回归，否则省下来的钱会以体验为代价。</li></ul>' },
      { h: '易错点', html: '<ul><li>只说「用便宜模型」，不讲任务分级与路由。</li><li>不做缓存，把稳定前缀每轮重发。</li><li>不量化，拍脑袋裁上下文导致效果崩。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Agent 大厂面试题汇总（GitHub）', url: 'https://github.com/Reus-Wang168/llm-master/blob/HEAD/docs/interview/llm/agent_interview.md', note: '含「Agent 的 Token 消耗很大怎么优化成本」的排序答法' },
      { title: 'RAG 大厂面试题汇总', url: 'https://gitcode.csdn.net/69e75c5c0a2f6a37c5a15642.html', note: 'RAG 侧的 token 控制：压缩、窗口管理、模型路由、缓存' }
    ],
    refs: [
      { title: 'Anthropic - Prompt caching', url: 'https://www.anthropic.com/news/prompt-caching', supports: '缓存频繁使用上下文；长提示成本最多降 90%、延迟最多降 85%；缓存写入贵 25%、读取按 10% 计价；适用多轮工具调用与长指令集' },
      { title: 'Anthropic - How we built our multi-agent research system', url: 'https://www.anthropic.com/engineering/multi-agent-research-system', supports: 'agent 约 4x、多 agent 约 15x 于普通对话的 token；并行工具调用可将复杂查询耗时降低最多 90%' }
    ]
  },
  {
    id: 'ai-agent-evaluation',
    title: 'Agent 的效果怎么评估？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:02',
    read: 6,
    hot: true,
    tags: ['评估', 'LLM-as-Judge', '指标'],
    summary: '分层建指标：任务成功率、子步骤成功率、轨迹质量、成本与延迟。方法上规则判定优先，开放式用 LLM-as-Judge，但评审模型有偏差，必须人工抽检校准。',
    sections: [
      { h: '30 秒速答', html: '<p>指标至少四层：</p><ul><li><strong>任务级</strong>：最终是否达成用户目标（成功率）。</li><li><strong>步骤级</strong>：检索命中、工具调用成功、参数校验通过的比例。</li><li><strong>轨迹质量</strong>：步数是否冗余、有没有来回犹豫、有没有重复调用。</li><li><strong>成本与延迟</strong>：单任务 token、P95 延迟。</li></ul><p>方法上：有硬性结果的用规则判定（订单号对不对、测试过没过），开放式用 <strong>LLM-as-Judge</strong>，但要有偏差意识和人工抽检。</p>' },
      { h: '展开：LLM 评审的可信度边界', html: '<p>MT-Bench 那篇论文给了可引用的结论：强模型做评审（如 GPT-4）与人类偏好的一致率<strong>超过 80%</strong>，与人类之间的一致率相当。所以「用模型评模型」是可扩展且可解释的近似手段。</p><p>但同一篇也列了它的偏差：<strong>位置偏差、冗长偏好、自我增强偏差，以及推理能力有限</strong>。实践对策就是三条：交换候选顺序消除位置偏差、控制长度影响、抽一部分人工复核校准。</p>' },
      { h: '场景与取舍', html: '<p>评估集怎么来？最实用的是<strong>用失败轨迹构造数据集</strong>：把线上失败的轨迹收集起来，人工标注错在哪个节点，再拿来当回归集。这样每次改动都能验证「上次踩的坑有没有回来」。</p><p>另外要区分「能力评估」和「回归评估」：前者用公开基准看模型行不行，后者用自家业务集看改动有没有退化。只跑公开榜不能证明你的 agent 在生产上没问题。</p>' },
      { h: '高频追问', html: '<ul><li><strong>评审模型和被评模型是同一个怎么办？</strong> 会有自我增强偏差，尽量换模型，或至少做人工抽检。</li><li><strong>开放式任务怎么定标准？</strong> 先写评分 rubric（准确性、完整性、引用支撑），再让评审按 rubric 打分，比一句「好不好」稳定得多。</li><li><strong>要不要评过程？</strong> 要。只看最终答案会漏掉「绕了 20 步才答对」这种成本问题。</li></ul>' },
      { h: '易错点', html: '<ul><li>只报一个准确率，不分层不分工况。</li><li>把 LLM 评审当真理，不做抽检和偏差校正。</li><li>没有回归集，改一版好一版坏，无法判断。</li></ul>' }
    ],
    sourceHints: [
      { title: '2026 大模型智能体面试指南（CSDN）', url: 'https://blog.csdn.net/weixin_30558697/article/details/168503174', note: '提出任务级/子任务级/轨迹/成本四层指标与 LLM-as-Judge 结合' },
      { title: 'AI Agent 开发岗面经', url: 'http://www.sheratonhq.com/news/67970', note: '提到线上答非所问如何用日志与打分 agent 排查' }
    ],
    refs: [
      { title: 'Judging LLM-as-a-Judge with MT-Bench (arXiv 2306.05685)', url: 'https://arxiv.org/abs/2306.05685', supports: '强模型评审与人类偏好一致率超过 80%；存在位置、冗长、自我增强偏差与推理能力限制' },
      { title: 'Anthropic - How we built our multi-agent research system', url: 'https://www.anthropic.com/engineering/multi-agent-research-system', supports: 'agent 评估需要理解交互模式而非单个 agent 行为；必须可观测、紧反馈' }
    ]
  },
  {
    id: 'ai-enterprise-agent-design',
    title: '设计一个企业级 Agent 系统，要考虑哪些点？',
    category: 'AI工程',
    date: '2026-12-02',
    time: '11:01',
    read: 8,
    hot: true,
    tags: ['系统设计', '企业级', '架构'],
    summary: '五个必答面：工具与权限、记忆与状态、可靠性与成本、可观测性、安全。加分在于说清「先 workflow 后 agent」的演进路径和失败兜底。',
    sections: [
      { h: '30 秒速答', html: '<p>按五层展开：</p><ol><li><strong>工具层</strong>：统一接入（MCP 或内部注册表），权限分级（只读/读写/管理员），调用审计。</li><li><strong>状态与记忆</strong>：会话内状态用 checkpointer 持久化，跨会话偏好用 store，长对话做摘要与裁剪。</li><li><strong>可靠性</strong>：最大步数与 token 预算、工具超时与重试、幂等、熔断与降级、人工审批。</li><li><strong>可观测性</strong>：全链路 trace（思考、工具、结果、耗时、token）、成本看板、错误分类。</li><li><strong>安全</strong>：防注入、最小权限、数据脱敏、敏感操作审计。</li></ol>' },
      { h: '展开：演进路径比架构图更重要', html: '<p>Anthropic 的建议是先从最简单的方案起步，只在需要时增加复杂度——对多数应用，单次调用加检索和少样本示例就够。所以企业级设计的正确叙事是<strong>渐进</strong>：先用 workflow 把主干流程跑通（可预测、可审计），再把真正需要临场判断的节点换成 agent，稳定下来的路径再固化成 workflow。</p><p>多 agent 要放在最后考虑：官方数据显示多 agent 的 token 是普通对话的 15 倍左右，只有在任务价值高、能真正并行、信息量超过单窗口时才划算。</p>' },
      { h: '场景与取舍', html: '<p>三个绕不开的取舍：<strong>自主性 vs 可审计</strong>（越自主越难解释）、<strong>延迟 vs 质量</strong>（多轮检索和重排都换质量）、<strong>成本 vs 覆盖</strong>（工具越多能力越强但误选和 token 都上升）。</p><p>还有一个组织层面的：工具由谁维护。工具散落在各业务团队时，描述质量参差不齐，agent 表现会莫名其妙地差——这也是 MCP 这类标准化的真正价值：把工具变成有 owner 的服务。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么灰度上线？</strong> 先内部只读场景，再放开写操作且必过审批，最后才谈自主执行。</li><li><strong>怎么控成本？</strong> 预算按任务设上限，缓存稳定前缀，模型路由，按环节统计 token。</li><li><strong>出错了怎么复盘？</strong> 靠 trace 回放：定位是工具错、检索错还是决策错，再把这条轨迹加进回归集。</li></ul>' },
      { h: '易错点', html: '<ul><li>一上来画多 agent 大图，不讲为什么需要多 agent。</li><li>只讲功能不讲权限、审计、兜底。</li><li>没有成本与延迟预算，方案落不了地。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Agent 大厂面试题汇总（GitHub）', url: 'https://github.com/Reus-Wang168/llm-master/blob/main/docs/interview/llm/agent_interview.md', note: '给出企业级 Agent 系统设计的五个必答要点' },
      { title: '2026 大模型智能体面试指南', url: 'https://blog.csdn.net/weixin_30558697/article/details/168503174', note: '从核心考点到生产级系统设计的组织方式' }
    ],
    refs: [
      { title: 'Anthropic - Building effective agents', url: 'https://www.anthropic.com/engineering/building-effective-agents', supports: '建议从最简方案起步、只在需要时增加复杂度；agent 需沙箱测试与护栏；workflow 提供可预测性' },
      { title: 'OWASP - LLM01:2025 Prompt Injection', url: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/', supports: '最小权限、高危操作人工审批、隔离不可信内容、审计与对抗测试' },
      { title: 'Anthropic - How we built our multi-agent research system', url: 'https://www.anthropic.com/engineering/multi-agent-research-system', supports: '多 agent 约 15x token；仅在高价值、可并行、超单窗口信息量时适用' }
    ]
  },
  {
    id: 'cache-db-consistency',
    title: '如何保证缓存与数据库的一致性？',
    category: '缓存',
    date: '2026-12-02',
    time: '12:10',
    read: 8,
    hot: true,
    tags: ['Redis', '缓存一致性', 'Cache Aside', '延迟双删'],
    summary: '标准解是 Cache-Aside：读时回填、写时先更新 DB 再删缓存，拿到的是最终一致。延迟双删只降低概率，删除失败要靠重试和 binlog 补偿兜底。',
    sections: [
      { h: '30 秒速答', html: '<p>标准答案是 <strong>Cache-Aside（旁路缓存）</strong>：读时先查缓存，未命中查 DB 再回填；写时<strong>先更新 DB，再删除缓存</strong>，而不是更新缓存。它保证的是<strong>最终一致</strong>，不是强一致。</p><p>「先删缓存再写库」是错的：从删完到 DB 更新完成之间，别的线程会把旧值读回缓存。删除失败的兜底顺序是：有限重试 → 消息队列异步重试 → 订阅 binlog 由下游删。延迟双删只是降低概率，延迟多久没有标准答案。</p>' },
      { h: '展开：写顺序与延迟双删', html: '<ul><li><strong>先删缓存，再写 DB</strong>：线程 A 删缓存 → 线程 B 读缓存未命中，读到 DB 旧值 → B 回填旧值 → A 才更新 DB。缓存从此长期是旧值，这是必现的坑。</li><li><strong>先写 DB，再删缓存</strong>：线程 B 读到 DB 旧值，正要回填时，A 完成了「更新 DB + 删缓存」，B 再把旧值写回。窗口极窄，要求 B 的「读 DB → 回填」完整跨过 A 的「写 DB → 删缓存」，所以概率低，但不是零。</li></ul><p>所以顺序选「先写库后删缓存」，再用 TTL 兜住残余窗口。</p><p>删而不是更新，有三个原因：并发写会互相覆盖（两个写请求的缓存更新顺序可能和 DB 相反）；缓存值常常是多次查询拼出来的，写时算一遍可能白算（写多读少）；删是幂等的，更新不是。代价是下一次读要回源一次。</p><p>延迟双删的做法是「删缓存 → 写 DB → 延迟几百毫秒再删一次」。第二次删是为了干掉在写窗口里被读线程回填的旧值；延迟的常见解释是等主从复制追上（否则从库读到的还是旧值），但延迟多久只能拍，睡在请求线程里还会拉高 RT，工程上更常见的是丢进延迟队列异步删。它仍然是最终一致：延迟窗口内读到的就是脏数据，只是窗口被压小了。</p>' },
      { h: '场景与取舍', html: '<p>按一致性要求分档：</p><ul><li><strong>可容忍秒级不一致</strong>（商品详情、文章、类目）：Cache-Aside + 合理 TTL，够用。</li><li><strong>强一致</strong>（库存、余额）：不要指望缓存方案，读写锁（Redisson 读写锁）或直接在 DB 做原子扣减，代价是吞吐。</li><li><strong>跨服务、多数据源</strong>：以 DB 为唯一真相源，订阅 binlog（Canal / Debezium）驱动缓存失效，业务代码不耦合。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>删缓存失败怎么办？</strong> 先有限次重试；仍失败就发 MQ 让消费者重试；再兜不住靠 binlog 补偿。只记日志等人工处理是最差解。</li><li><strong>延迟双删延迟多久？</strong> 没有标准值，通常按主从延迟估 500ms~1s。面试官想听的是「我知道它只是降低概率」，不是背一个数字。</li><li><strong>事务里什么时候删？</strong> 必须在事务提交之后删。写在 <code>@Transactional</code> 方法里，删除可能先于提交执行，别的线程会读到未提交的旧值并回填。</li><li><strong>TTL 设多长？</strong> 按数据变更频率和容忍度定，它是最后的兜底，不是主要手段。</li></ul>' },
      { h: '易错点', html: '<ul><li>把「先删缓存再写库」当标准答案。</li><li>说延迟双删能保证强一致，或能给出一个「正确」的延迟时间。</li><li>认为「更新缓存」比「删除缓存」好。</li><li>只讲删除，不讲删除失败后的补偿链路。</li><li>忘了 TTL 兜底，也忘了事务提交顺序。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Redis 常见面试题（一）：双写一致、Canal、持久化与淘汰（腾讯云开发者社区）', url: 'https://developer.cloud.tencent.com/article/2436822', note: '确认「如何保证缓存与数据库一致性」是高频题，常见追问为延迟双删、读写锁、Canal' },
      { title: 'Redis 双写一致性：旁路缓存、延迟双删、读写锁、异步通知（CSDN）', url: 'https://blog.csdn.net/qq_49232751/article/details/155753509', note: '给出两个写顺序的并发时序与追问清单' }
    ],
    refs: [
      { title: 'Microsoft Azure Architecture Center - Cache-Aside pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside', supports: '读三步流程、写时先更新数据存储再失效缓存、顺序重要性、该模式不保证强一致' },
      { title: 'MySQL 8.4 Reference Manual - The Binary Log', url: 'https://dev.mysql.com/doc/refman/8.4/en/binary-log.html', supports: 'binlog 记录数据变更，是 Canal/Debezium 订阅失效的前提' }
    ]
  },
  {
    id: 'bloom-filter-principle',
    title: '布隆过滤器的原理是什么？为什么不能删除元素？',
    category: '缓存',
    date: '2026-12-02',
    time: '12:00',
    read: 7,
    hot: true,
    tags: ['布隆过滤器', '缓存穿透', 'RedisBloom', '概率数据结构'],
    summary: '位数组加 k 个哈希：判断「不存在」一定准，判断「存在」可能误报。标准布隆不能删元素，因为一个位被多个元素共享，要删得换计数布隆或布谷鸟过滤器。',
    sections: [
      { h: '30 秒速答', html: '<p>布隆过滤器是一个<strong>位数组 + k 个哈希函数</strong>。插入元素时把 k 个位置置 1；查询时只要有一位是 0，就<strong>一定不存在</strong>；全是 1，只能判定「<strong>可能存在</strong>」。所以它有假阳性、没有假阴性。</p><p>标准布隆过滤器<strong>不能删除元素</strong>：一个位被多个元素共享，把它清 0 会误伤其他元素。要支持删除得换计数布隆（每位改成计数器）或布谷鸟过滤器。</p>' },
      { h: '展开：误判率是被参数决定的', html: '<p>误判率随插入量上升，估算公式是 <code>p ≈ (1 - e^(-kn/m))^k</code>，其中 m 是位数、n 是元素数、k 是哈希个数。给定 n 和目标 p，最优 <code>k ≈ (m/n)·ln2</code>；p=1% 时大约需要 9.6 bit/元素。这也解释了为什么「容量估小了」会出事：n 超了，误判率不是线性上涨，而是快速逼近 1。</p><p>Redis 里的实现是 RedisBloom 模块：<code>BF.RESERVE key error_rate capacity</code> 建表，<code>BF.ADD</code> / <code>BF.EXISTS</code> 读写。它默认会自动扩容：容量满了就新建子过滤器（默认 expansion=2），代价是误判率和查询成本随子过滤器数量上升；只有加了 <code>NONSCALING</code> 才会在写满时直接报错。</p>' },
      { h: '场景与取舍', html: '<p>最典型的用法是挡在缓存前面防穿透：请求先过布隆，判定「一定不存在」就直接返回，不再查 Redis 和 DB。注意它只能挡<strong>从来没出现过</strong>的 key；数据被删除后，位数组里仍留着 1，所以删除场景要配合计数布隆或缓存空值。其他场景：爬虫 URL 去重、推荐系统已读过滤、注册查重的前置拦截。</p><p>和「缓存空值」比：布隆省内存、能挡住随机 ID 攻击，但需要维护、有误判；空值方案实现最简单，缺点是遇到每次换 ID 的攻击会写入大量空 key。生产里常常两个一起用。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么不能删？</strong> 位是共享的，清 0 会让其他映射到这一位的元素被误判为不存在——这就破坏了「没有假阴性」的前提。</li><li><strong>计数布隆怎么删？</strong> 每个位换成多位计数器，插入 +1、删除 -1，计数为 0 才代表该位没人用。代价是内存涨几倍，还有计数器溢出问题。</li><li><strong>误判了会怎样？</strong> 只是多查一次 DB，不影响正确性；所以它适合做「前置过滤」，不能做「存在性证明」。</li><li><strong>能不能持久化 / 共享？</strong> 位数组可以落盘；放在 Redis 里天然被多实例共享，本地版则每个实例各一份。</li></ul>' },
      { h: '易错点', html: '<ul><li>说布隆过滤器「判断准确」。</li><li>说它支持删除，或以为 <code>BF.ADD</code> 有对应的删除命令。</li><li>忽略容量规划，以为误判率是建表时写死的。</li><li>把「不存在」和「已删除」混为一谈。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Redis 面试常见问题：缓存雪崩、缓存击穿以及缓存穿透（腾讯云）', url: 'https://cloud.tencent.com.cn/developer/article/2226161', note: '布隆过滤器是穿透的标准解法之一，题集普遍把它作为独立追问' },
      { title: '新版最全 Redis 面试题知识点整理（力扣）', url: 'https://leetcode.cn/circle/discuss/pLsmO2/', note: '确认布隆过滤器原理与「能否删除」是常见追问' }
    ],
    refs: [
      { title: 'Burton H. Bloom - Space/Time Trade-offs in Hash Coding with Allowable Errors (CACM, 1970)', url: 'https://dl.acm.org/doi/10.1145/362686.362692', supports: '布隆过滤器原始论文：允许假阳性、不允许假阴性的设计目标' },
      { title: 'Redis Docs - Bloom filter', url: 'https://redis.io/docs/latest/develop/data-types/probabilistic/bloom-filter/', supports: 'BF.EXISTS 语义：1 表示可能存在，0 表示一定不存在；命令集中没有任何删除单个元素的命令' },
      { title: 'Fan et al. - Summary Cache: A Scalable Wide-Area Web Cache Sharing Protocol (2000)', url: 'https://doi.org/10.1109/90.851975', supports: '计数布隆过滤器（Counting Bloom Filter）的提出，用于支持删除' }
    ]
  },
  {
    id: 'redis-expire-eviction',
    title: 'Redis 的过期删除策略和内存淘汰策略有什么区别？',
    category: '缓存',
    date: '2026-12-02',
    time: '11:50',
    read: 8,
    hot: true,
    tags: ['Redis', '过期删除', '内存淘汰', 'LRU', 'LFU'],
    summary: '过期删除管「到点该消失」，靠惰性删除加定期抽样；内存淘汰管「满了删谁」，靠 maxmemory-policy。默认 noeviction，写命令直接报错。',
    sections: [
      { h: '30 秒速答', html: '<p>这是两件不同的事：<strong>过期删除</strong>解决「到点了该消失」，靠<strong>惰性删除 + 定期删除</strong>；<strong>内存淘汰</strong>解决「内存满了删谁」，靠 <code>maxmemory-policy</code>。默认策略是 <code>noeviction</code>：内存到顶后写命令直接报错，读命令还能用。</p><p>策略一共 8 种：<code>noeviction</code>，以及 allkeys / volatile 两族各 4 种（lru、lfu、random，volatile 多一个 ttl）。注意 <code>volatile-*</code> 只淘汰设了 TTL 的 key，一个都没有时等同于不淘汰。新版官方文档另列了 LRM 两个变体，共 10 种。</p>' },
      { h: '展开：为什么过期要两种策略配合', html: '<p>只用惰性删除，没人访问的过期 key 永远占着内存；只用定期删除，就得全表扫描，CPU 扛不住。实际做法是访问时顺手检查（惰性），加上后台周期性<strong>随机抽样</strong>——抽一批，如果过期比例超过 25% 就再来一轮，用 <code>active-expire-effort</code> 调力度。Redis 6 之后又加了基数树来记住「快要过期」的 key，减少已逻辑过期但仍占内存的隐藏开销。</p><p>淘汰发生在命令写入导致内存超限时，按策略挑 key 删，直到降回上限以下。LRU 和 LFU 都是<strong>近似</strong>实现：不维护全局链表，而是随机抽样比较，<code>maxmemory-samples</code> 默认 5、上限 64，调到 10 就非常接近真实 LRU，代价是更多 CPU。LFU 从 4.0 开始支持，用 0~255 的概率计数器（Morris counter）估访问频率，<code>lfu-log-factor</code> 控制计数增长快慢，<code>lfu-decay-time</code> 默认 1 分钟衰减一次，避免历史热 key 永久占位。</p>' },
      { h: '场景与取舍', html: '<ul><li><strong>纯缓存</strong>：<code>allkeys-lru</code> 最稳；热点长期稳定、有明显长尾时用 <code>allkeys-lfu</code>。</li><li><strong>一个实例同时放缓存和持久 key</strong>：才用 <code>volatile-*</code>，否则容易把不该淘汰的数据删掉。更好的做法是拆成两个实例。</li><li><strong>maxmemory 不能等于机器内存</strong>：要留出 fork 做 RDB 时的 COW 余量、内存碎片和复制缓冲区。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>过期了为什么还占内存？</strong> 惰性删除要等访问，定期删除是抽样，没被抽到的就暂时留着；从库更明显，它不主动过期，等主库的 DEL 同步过来。</li><li><strong>主从下过期 key 怎么处理？</strong> 从库不自己删，读到逻辑过期的 key 按不存在处理，物理删除等主库同步。</li><li><strong>为什么不用一个定时器管每个 key？</strong> 百万级 key 就是百万级定时器，内存和调度成本都不可接受。</li><li><strong>LRU 和 LFU 怎么选？</strong> 看访问模式：短期突发的热点用 LRU，长期稳定的热点用 LFU，LFU 还能避免「一次批量扫描把缓存冲掉」。</li></ul>' },
      { h: '易错点', html: '<ul><li>把过期删除和内存淘汰混成一件事。</li><li>说默认策略是 <code>allkeys-lru</code>。</li><li>以为 <code>volatile-lru</code> 会淘汰没设 TTL 的 key。</li><li>说定期删除是「遍历所有 key」。</li><li>以为 LRU 是精确的，不知道是抽样近似。</li></ul>' }
    ],
    sourceHints: [
      { title: '新版最全 Redis 面试题知识点整理（力扣）', url: 'https://leetcode.cn/circle/discuss/pLsmO2/', note: '含「2000w 数据只存 20w 热点」这类淘汰策略应用题' },
      { title: 'Redis 面试题：数据类型、持久化、高可用与性能', url: 'https://www.redis.com.cn/redis-interview-questions.html', note: '列出 8 种淘汰策略，确认该题的高频形态' }
    ],
    refs: [
      { title: 'Redis Docs - Key eviction', url: 'https://redis.io/docs/latest/develop/reference/eviction/', supports: '策略清单、近似 LRU 抽样、maxmemory-samples、LFU 从 4.0 起、lfu-log-factor 与 lfu-decay-time 默认值' },
      { title: 'redis.conf (Redis 7.4)', url: 'https://github.com/redis/redis/blob/7.4/redis.conf', supports: '默认 maxmemory-policy noeviction、8 种策略注释、maxmemory-samples 默认 5 上限 64' },
      { title: 'Redis 源码 expire.c (7.4)', url: 'https://github.com/redis/redis/blob/7.4/src/expire.c', supports: 'activeExpireCycle 的抽样与 25% 阈值实现' }
    ]
  },
  {
    id: 'redis-hotkey-bigkey',
    title: '热 key 和大 key 怎么发现、怎么处理？',
    category: '缓存',
    date: '2026-12-02',
    time: '11:45',
    read: 7,
    hot: true,
    tags: ['Redis', '热key', '大key', 'UNLINK'],
    summary: '热 key 是访问集中打爆单分片，大 key 是单值太大阻塞网络与释放。发现靠 --hotkeys / --bigkeys / MEMORY USAGE，治理靠本地缓存、副本打散、拆分和 UNLINK。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>热 key</strong> 是访问量集中在少数 key 上，打爆所在分片和单线程；<strong>大 key</strong> 是单个 value 太大（几 MB 的 String，或几百万元素的 Hash/List），危害在网络传输、删除释放和迁移。</p><p>发现手段：<code>redis-cli --hotkeys</code>（要求 <code>maxmemory-policy</code> 是 <code>*lfu</code>）、<code>--bigkeys</code> 和 <code>--memkeys</code>（基于 SCAN 采样，不阻塞）、<code>MEMORY USAGE key</code>、代理层或客户端埋点统计。治理：热 key 用本地缓存 + 副本打散 + 限流；大 key 用拆分 + 压缩 + <code>UNLINK</code>。</p>' },
      { h: '展开：为什么加机器救不了热 key', html: '<p>集群按 key 的 slot 分片，同一个 key 永远落在同一个分片，加节点不会把它拆开。要打散只能造副本——把 key 复制成 <code>key:0</code> 到 <code>key:N</code>，读的时候随机挑一个；或者把最热的一小部分放进进程内缓存。</p><p>大 key 的判断没有官方阈值，经验上是 String 超过几 MB、集合元素到十万级就要警惕。它的危害是复合的：单次 <code>HGETALL</code> 要序列化全部元素并占满输出缓冲区；<code>DEL</code> 在主线程里释放内存，复杂度 O(N)，几百万元素的 key 能卡住几百毫秒；集群扩容做 slot 迁移时也会超时。</p>' },
      { h: '场景与取舍', html: '<p>热 key 是「读放大」问题，大 key 是「单次操作成本」问题，手段不通用。拆分大 key 要改业务代码和 key 设计，成本最高，先确认它真的是瓶颈（看慢查询、网络出口、CPU）。压缩能省内存但耗 CPU，对延迟敏感的接口要谨慎。副本打散会带来一致性问题：多个副本的更新要都写成功，或者接受短暂不一致。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么 <code>--hotkeys</code> 必须开 LFU？</strong> 它读的是每个对象的访问频率计数，LRU 策略下不维护这个计数。</li><li><strong><code>MONITOR</code> 能找热 key 吗？</strong> 能，但每个命令都要转发，性能损耗大，只能短时间排障用。</li><li><strong>大 key 怎么删？</strong> 用 <code>UNLINK</code>，它在后台线程渐进释放；也可以配 <code>lazyfree-lazy-*</code> 让过期、淘汰、覆盖等场景都异步释放。</li><li><strong><code>KEYS *</code> 为什么不能用？</strong> O(N) 全表遍历且阻塞主线程，生产环境用 <code>SCAN</code> 游标分批。</li></ul>' },
      { h: '易错点', html: '<ul><li>用 <code>KEYS *</code> 或 <code>HGETALL</code> 去找/读大 key。</li><li>以为 <code>DEL</code> 是 O(1)，不知道释放内存会阻塞。</li><li>认为加集群节点能解决热 key。</li><li>只说「拆 key」，不说拆分后业务怎么聚合成完整数据。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Redis 最常见的 10 道面试题（CSDN）', url: 'https://blog.csdn.net/onecuponeafternoon/article/details/142637649', note: '把 HotKey 与 BigKey 作为独立问题列出，给出 UNLINK、拆分等解法' },
      { title: '新版最全 Redis 面试题知识点整理（力扣）', url: 'https://leetcode.cn/circle/discuss/pLsmO2/', note: '确认热 key / 大 key 属于高频运维类追问' }
    ],
    refs: [
      { title: 'Redis Docs - redis-cli', url: 'https://redis.io/docs/latest/develop/tools/cli/', supports: '--bigkeys 基于 SCAN 分析键空间；--memkeys 按内存找大 key；--hotkeys 仅在 maxmemory-policy 为 *lfu 时有效' },
      { title: 'Redis Docs - UNLINK', url: 'https://redis.io/docs/latest/commands/unlink/', supports: 'UNLINK 在另一线程回收内存、不阻塞；DEL 阻塞；复杂度说明' },
      { title: 'redis.conf (Redis 7.4) - LAZY FREEING', url: 'https://github.com/redis/redis/blob/7.4/redis.conf', supports: 'DEL 对聚合类型可能阻塞数秒；lazyfree-lazy-expire/eviction/server-del 等配置' }
    ]
  },
  {
    id: 'multi-level-cache',
    title: '多级缓存怎么设计？本地缓存和 Redis 怎么保证一致？',
    category: '缓存',
    date: '2026-12-02',
    time: '11:40',
    read: 7,
    hot: true,
    tags: ['多级缓存', 'Caffeine', '本地缓存', '客户端缓存'],
    summary: '本地缓存扛极热、Redis 做共享层、DB 兜底。难点不是性能而是本地缓存的一致性：多实例各一份，更新要广播失效，广播可能丢，必须用短 TTL 兜底。',
    sections: [
      { h: '30 秒速答', html: '<p>典型三层：<strong>本地缓存（Caffeine）→ Redis → DB</strong>。本地缓存扛极热数据、省一次网络往返；Redis 做跨实例共享层；DB 兜底。命中率靠数据分层，不靠把三层都塞满。</p><p>真正的难点是<strong>本地缓存的一致性</strong>：每个实例各存一份，DB 更新后必须广播失效；广播可能丢，所以本地缓存一定要有<strong>秒级 TTL</strong> 作为最终兜底。</p>' },
      { h: '展开：分层职责与失效链路', html: '<p>分层要划清：本地只放「极热、量小、变化少」的数据，比如配置、类目、商品基础信息，容量控制在万级并设上限；Redis 放全量热点，承担跨实例共享；DB 是唯一真相源。回源路径上仍要防击穿——本地和 Redis 同时失效时，用互斥锁或逻辑过期只放一个线程回源。</p><p>一致性有两条路：一是写 DB 后删 Redis，再通过 MQ 广播或 Redis pub/sub 通知各实例清本地；二是用 Redis 6 的客户端缓存（client-side caching），服务端用 tracking 记录每个连接读过哪些 key，key 变更时通过 RESP3 推送失效消息，客户端库自动清本地。后者省事，但连接一断就会清空整个本地缓存，要有兜底。</p>' },
      { h: '场景与取舍', html: '<p>适合读多写少、能容忍秒级不一致的场景；库存、余额、权限这类强一致数据不要放本地缓存。成本上要算两笔：内存 × 实例数（100 个实例各存 200MB 就是 20GB），以及每次变更的广播风暴（大集群里一次更新可能触发上万条失效消息）。</p>' },
      { h: '高频追问', html: '<ul><li><strong>本地缓存怎么防 OOM？</strong> 用 Caffeine 的 <code>maximumSize</code> 或 <code>maximumWeight</code> 加上 <code>expireAfterWrite</code>，不要用无界 Map。</li><li><strong>广播丢了怎么办？</strong> 短 TTL 兜底 + 数据带版本号，读到旧版本主动回源。</li><li><strong>和 CDN 什么关系？</strong> CDN 缓存的是 HTTP 响应，服务在边缘节点；多级缓存缓存的是业务对象，服务在应用进程和 Redis，两者可以叠加。</li><li><strong>本地缓存要不要预热？</strong> 要，否则发布瞬间全部回源，等于自己制造一次雪崩。</li></ul>' },
      { h: '易错点', html: '<ul><li>只讲「多一层更快」，不讲多实例不一致。</li><li>本地缓存不设上限，靠 GC 兜底。</li><li>把本地缓存当强一致用。</li><li>忽略广播风暴和连接断开导致的全量失效。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Redis 核心知识与面试高频考点全解析（博客园）', url: 'https://www.cnblogs.com/tlnshuju/p/19152589', note: '把「本地缓存 + Redis」作为雪崩与性能优化方案提出，可确认多级缓存题的常见问法' },
      { title: 'Redis 常见面试题（一）（腾讯云开发者社区）', url: 'https://developer.cloud.tencent.com/article/2436822', note: '含多级缓存（Guava/Caffeine）与降级限流的组合追问' }
    ],
    refs: [
      { title: 'Redis Docs - Client-side caching introduction', url: 'https://redis.io/docs/latest/develop/clients/client-side-caching/', supports: 'tracking 记录连接读过的 key、变更时推送失效、断连会清空本地缓存、内存上限与淘汰' },
      { title: 'Caffeine Wiki', url: 'https://github.com/ben-manes/caffeine/wiki', supports: 'maximumSize / maximumWeight / expireAfterWrite 等容量与过期策略' }
    ]
  },
  {
    id: 'cache-warmup-degrade',
    title: '缓存预热、降级、限流分别怎么做？',
    category: '缓存',
    date: '2026-12-02',
    time: '11:36',
    read: 6,
    hot: false,
    tags: ['缓存预热', '降级', '限流', '高可用'],
    summary: '三道防线：预热是事前把热点灌进缓存，降级是故障时返回兜底数据保核心，限流是在入口限制 QPS 保护 DB。顺序是先灌、再限、最后降。',
    sections: [
      { h: '30 秒速答', html: '<p>这是缓存故障时的三道防线：<strong>预热</strong>是事前把热点数据主动灌进缓存，避免冷启动回源打穿；<strong>降级</strong>是缓存或下游不可用时返回兜底数据、保核心链路；<strong>限流</strong>是在入口限制 QPS，保护 DB 不被压垮。</p><p>三者顺序是：能提前灌就灌，灌不了就限流，已经打进来就降级。</p>' },
      { h: '展开：三种手段各自的关键动作', html: '<p>预热常见三种做法：按业务热点清单在发布后批量写入；启动时加载全量基础数据（适合小表）；用 binlog 回放或离线任务把历史热 key 重建。要点是<strong>分批 + 限速</strong>，一次性灌几十万 key 会把 Redis 和 DB 自己打满。</p><p>降级要分级：一级是缓存层兜底（本地缓存、返回旧值 stale-if-error）；二级是功能降级（关闭非核心推荐、评论）；三级是页面降级（静态兜底页）。每种都要有开关和兜底数据，不能等故障时临时写代码。</p><p>限流放在最外层才有效——网关或应用入口，用令牌桶控制速率；放到 DB 前面已经晚了，因为连接和线程已经被占住。限流后要明确返回什么：排队、429、还是默认值。</p>' },
      { h: '场景与取舍', html: '<p>预热有成本：数据量大时占用发布窗口，且预热完可能立刻过期，要和 TTL 一起设计。降级会损失功能，必须提前和业务确认哪些能关。限流阈值只能靠压测得出，拍脑袋的阈值要么没效果，要么误杀正常流量。</p>' },
      { h: '高频追问', html: '<ul><li><strong>Redis 整个挂掉怎么办？</strong> 本地缓存顶一阵 + 限流 + 降级到 DB 的只读核心接口，同时快速失败，不要无限重试把 DB 拖死。</li><li><strong>怎么验证降级有效？</strong> 定期做故障演练，直接把 Redis 摘掉看系统表现，而不是等真出事。</li><li><strong>预热把 Redis 打满了怎么办？</strong> 降批次、加间隔、只灌 Top N，并确认 <code>maxmemory</code> 和淘汰策略是否合理。</li></ul>' },
      { h: '易错点', html: '<ul><li>把预热理解成「给 key 设个 TTL」。</li><li>降级没有兜底数据，等于把错误直接抛给用户。</li><li>限流放在 DB 前面，起不到保护作用。</li><li>没有开关、没有演练，方案只存在文档里。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Redis 常见面试题（一）（腾讯云开发者社区）', url: 'https://developer.cloud.tencent.com/article/2436822', note: '雪崩解法中明确包含降级限流与多级缓存，可确认该组合题的常见问法' },
      { title: 'Redis 核心知识与面试高频考点全解析（博客园）', url: 'https://www.cnblogs.com/tlnshuju/p/19152589', note: '给出限流降级、多级缓存的组合答案' }
    ],
    refs: [
      { title: 'Microsoft Azure Architecture Center - Cache-Aside pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside', supports: 'Priming：启动时预填充常用数据，以及缓存过期/驱逐后仍有效' },
      { title: 'Microsoft Azure Architecture Center - Circuit Breaker pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker', supports: '故障时快速失败、避免重试风暴拖垮下游' },
      { title: 'Microsoft Azure Architecture Center - Rate Limiting pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/rate-limiting-pattern', supports: '入口限流保护后端、限流后返回策略' }
    ]
  },
  {
    id: 'redis-why-fast',
    title: 'Redis 为什么快？它到底是单线程还是多线程？',
    category: '缓存',
    date: '2026-12-02',
    time: '11:34',
    read: 7,
    hot: true,
    tags: ['Redis', '单线程', 'IO多路复用', 'io-threads'],
    summary: '快在纯内存、紧凑数据结构、IO 多路复用和单线程免锁。单线程只指命令执行；6.0 起网络读写可多线程，持久化和 UNLINK 也有后台线程。',
    sections: [
      { h: '30 秒速答', html: '<p>快的四个来源：<strong>纯内存操作</strong>、<strong>紧凑高效的数据结构</strong>、<strong>IO 多路复用</strong>（epoll 单线程管大量连接）、<strong>命令执行单线程</strong>（没有锁竞争和上下文切换）。</p><p>但「单线程」只指命令执行。Redis 6.0 起网络读写可以多线程（<code>io-threads</code>，默认关闭，且默认只多线程写）；持久化、<code>UNLINK</code> 释放内存、部分阻塞命令也跑在后台线程。</p>' },
      { h: '展开：单线程为什么反而快', html: '<p>内存操作是纳秒级，命令本身很短，瓶颈通常在网络而不在 CPU；单线程省掉了加锁、原子操作和线程切换，还让命令天然串行、语义简单。官方 FAQ 也说得很直白：CPU 很少成为瓶颈，真要用多核，更推荐<strong>多开实例再分片</strong>。</p><p><code>io-threads</code> 只分担 socket 读写和协议解析，命令仍在主线程串行执行，所以它不是「多线程 Redis」。官方建议至少 4 核才开，4 核用 2~3 个线程，8 核用 6 个，超过 8 个收益很小；这个参数不能 <code>CONFIG SET</code> 热改，SSL 模式下也不生效。</p>' },
      { h: '场景与取舍', html: '<p>CPU 打满先别急着开多线程：先查有没有 <code>KEYS</code>、<code>HGETALL</code>、大 key 删除这类 O(N) 操作，以及有没有集中过期。确认是网络吞吐瓶颈，再开 <code>io-threads</code> 并配合客户端 pipelining；如果是单 key 太热，多线程也救不了，只能拆 key 或加本地缓存。最后手段才是分片多实例。</p>' },
      { h: '高频追问', html: '<ul><li><strong>6.0 的多线程会同时执行命令吗？</strong> 不会。多线程只做读写和解析，命令执行仍是单线程，所以不需要为数据结构加锁。</li><li><strong>为什么不用多线程执行命令？</strong> 共享数据结构要加锁，复杂度陡增，而瓶颈大多不在 CPU，收益不划算。</li><li><strong>pipelining 和 io-threads 有什么区别？</strong> pipelining 是客户端攒一批命令一次发，减少 RTT；io-threads 是服务端用多线程分担 socket 读写。两者可以叠加。</li><li><strong>为什么大 key 会拖慢整个实例？</strong> 命令执行是单线程，一个 O(N) 命令会把后面所有请求都堵住。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「Redis 是单线程的」，把后台线程和 IO 线程全忽略。</li><li>说 6.0 之后命令执行变成多线程。</li><li>把快只归因于「内存」，讲不出多路复用和数据结构。</li><li>忽略大 key 和 O(N) 命令对单线程的阻塞。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Redis 面试题：数据类型、持久化、高可用与性能', url: 'https://www.redis.com.cn/redis-interview-questions.html', note: '把「为什么快」「单线程模型」列为独立高频题' },
      { title: '新版最全 Redis 面试题知识点整理（力扣）', url: 'https://leetcode.cn/circle/discuss/pLsmO2/', note: '确认「Redis 单线程为什么快」的常见追问方向' }
    ],
    refs: [
      { title: 'Redis FAQ - How can Redis use multiple CPUs or cores?', url: 'https://redis.io/docs/latest/develop/get-started/faq/', supports: 'CPU 通常不是瓶颈；多核建议多开实例分片；4.0 起有后台线程，后续版本继续线程化' },
      { title: 'redis.conf (Redis 7.4) - THREADED I/O', url: 'https://github.com/redis/redis/blob/7.4/redis.conf', supports: 'io-threads 默认关闭、默认只多线程写、建议 4 核以上、超过 8 个线程收益小、不能 CONFIG SET 且 SSL 下不生效' }
    ]
  },
  {
    id: 'goldendb-architecture',
    title: 'GoldenDB 的整体架构是怎样的？四个模块各自负责什么？',
    category: '数据库',
    date: '2026-12-02',
    time: '12:40',
    read: 7,
    hot: true,
    tags: ['GoldenDB', '分布式数据库', 'CN', 'DN', 'GTM'],
    summary: '四模块：CN 无状态做解析优化与汇总，DN 按安全组一主多备存数据，GTM 管全局事务，管理节点管元数据与运维且不碰业务流量。',
    sections: [
      { h: '30 秒速答', html: '<p>GoldenDB 由四个核心模块组成：<strong>计算节点 CN</strong>、<strong>数据节点 DN</strong>、<strong>全局事务管理器 GTM</strong>、<strong>管理节点</strong>。</p><ul><li><strong>CN</strong>：无状态、多节点对等部署，接 SQL 后做解析和优化，生成分布式执行计划，再把结果汇总返回。</li><li><strong>DN</strong>：数据的最终存储，按<strong>安全组</strong>组织；组内一主多备，主可读写、备可提供读。</li><li><strong>GTM</strong>：维护全局事务和 GTID，主备加集群部署。</li><li><strong>管理节点</strong>：元数据、DDL、扩容、备份等运维，<strong>不在业务访问链路上</strong>。</li></ul><p>部署形态上：单分片、不带 GTM 是集中式；多分片、带 GTM 是分布式；两者可以混布。</p>' },
      { h: '展开：每个模块到底在做什么', html: '<p><strong>CN</strong> 不只是「代理」。它要接收 SQL、做逻辑与物理优化、生成满足分布式事务一致性的执行计划，执行过程中持续访问 DN，最后做结果集汇总与计算。所有 CN 对等且无状态，所以可以在线扩容，挂一个换一个连就行。</p><p><strong>DN</strong> 的最小单位是安全组：组内多个 DN 拥有相同数据，一个主用、其余备用，主备之间实时复制；主用提供读写，备用可以提供读，副本可以跨机房甚至异地，副本数没有硬限制。表数据按分片策略分布到不同安全组。</p><p><strong>GTM</strong> 维护全局事务的全生命周期——申请、释放、查询 GTID，记录活跃事务及快照。它自己是主备多机部署，进一步扩展成 GTM 集群，多个 GTM 与多个租户绑定，某个 GTM 切换只影响它绑定的租户。</p><p><strong>管理节点</strong> 提供 Insight 运维入口，管用户权限、元数据、CN/DN、DDL、节点扩容、备份恢复、统计告警。官方明确它不参与业务访问，所以没有负载压力。</p>' },
      { h: '场景与取舍', html: '<p>CN 无状态换来的是弹性：业务高峰加 CN 就能提升接入和计算能力，不用动数据。DN 加副本提升可靠性，但每个副本都要同步写入，副本越多写放大越明显，成本和收益要算。安全组跨机房部署能把 RPO 压到 0，代价是跨机房同步的延迟。</p><p>集中式模式只有单分片、没有 GTM，事务就是本地事务，适合数据量不大的业务；一旦要跨分片，就必须引入 GTM，链路变长但换来分布式事务能力。选型不是「分布式一定更好」，而是看数据规模和是否需要跨片事务。</p>' },
      { h: '高频追问', html: '<ul><li><strong>CN 挂了业务受影响吗？</strong> 影响很小，CN 无状态且对等，客户端重连到另一个 CN 即可。</li><li><strong>GTM 会不会是单点？</strong> 不会，主备加集群；而且按租户绑定，把故障影响面切小。</li><li><strong>备机能不能读？</strong> 能，读写分离会把部分读请求发到备节点；同步复制下读到的是已提交数据。</li><li><strong>管理节点挂了会不会影响交易？</strong> 不影响业务访问链路，但会影响 DDL、扩容、备份这些运维动作。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 CN 说成纯代理，忽略它还做优化和结果汇总。</li><li>把 DN 说成「就是 MySQL 实例」，漏掉安全组和主备复制这层。</li><li>讲架构时漏掉 GTM，而它恰恰是分布式事务的关键。</li><li>以为管理节点在业务请求链路上。</li></ul>' }
    ],
    sourceHints: [
      { title: 'GoldenDB 整体架构解析（ITPUB）', url: 'https://blog.itpub.net/31444449/viewspace-3182474', note: '把管理节点、计算节点、数据节点、全局事务节点四层拆开讲，是这道题的常见问法' },
      { title: '金篆 GoldenDB GDCA 认证题库', url: 'https://www.dunling.com/13516.html', note: '含「多数据节点依靠什么解决数据位置问题」「谁负责路由到数据节点」等架构题' }
    ],
    refs: [
      { title: '中兴通讯 GoldenDB 数据库 V6 技术白皮书（2025-08-15）', url: 'https://www.zte.com.cn/content/dam/zte-site/res-www-zte-com-cn/goldendb/250828%E5%86%85%E5%AE%B9%E6%9B%B4%E6%96%B0%E7%B4%A0%E6%9D%90/%E4%B8%AD%E5%85%B4%E9%80%9A%E8%AE%AFGoldenDB%E6%95%B0%E6%8D%AE%E5%BA%93V6%E6%8A%80%E6%9C%AF%E7%99%BD%E7%9A%AE%E4%B9%A6.pdf', supports: '四模块组成、CN 无状态对等、安全组一主多备、GTM 职责与主备集群、管理节点不参与业务访问、集中式/分布式部署差异' },
      { title: 'GoldenDB 分布式数据库产品页（中兴通讯）', url: 'https://zte.com.cn/china/solutions_latest/GoldenDB', supports: '分布式事务强一致、多地多中心同城 RPO=0、增强多数派协议、2500+ 节点集群能力' }
    ]
  },
  {
    id: 'goldendb-transaction',
    title: 'GoldenDB 如何保证分布式事务的强一致性？',
    category: '数据库',
    date: '2026-12-02',
    time: '12:35',
    read: 8,
    hot: true,
    tags: ['GoldenDB', '分布式事务', 'GTID', '2PC', '补偿'],
    summary: 'GTM 分配全局 GTID，写进每行的隐含列；CN 作协调者走改进 2PC，所有 DN 统一提交；某个 DN 提交失败时，DBAgent 按 GTID 从 binlog 构造反向语句回滚。',
    sections: [
      { h: '30 秒速答', html: '<p>核心是 <strong>GTM（全局事务管理器）</strong>：它为每个分布式写事务分配一个全局唯一、递增的 <strong>GTID</strong>；每张表都有一个 GTID 隐含列，写数据时一并写入。CN 作为协调者，基于<strong>改进的两阶段提交</strong>协调多个数据节点，所有 DN 统一提交。</p><p>关键差异在失败处理：如果某个 DN 提交失败，<strong>DBAgent 解析 binlog 找到携带该 GTID 的事务，构造反向语句把它回滚掉</strong>。所以原子性不是靠「所有节点都成功」，而是靠「已提交的也能补偿回来」。</p>' },
      { h: '展开：为什么普通 2PC 不够', html: '<p>普通 2PC 的软肋在提交阶段：协调者发出 COMMIT 后，如果部分参与者提交成功、部分失败或失联，就会留下跨节点的不一致；协调者自己宕机还会阻塞参与者。GoldenDB 的思路是把「谁属于同一个事务」变成数据的一部分——GTID 写进每一行，于是任何节点都能从自己的 binlog 里认出这个事务，进而反向抵消。</p><p>GTID 同时承担两个角色：一是<strong>定位</strong>，补偿时按 GTID 找事务；二是<strong>全局锁</strong>，更新数据时同步更新 GTID，配合 GTM 维护的活跃事务集合做并发控制与隔离。为了减少和 GTM 的交互，申请和释放 GTID 都做了批量优化。</p>' },
      { h: '场景与取舍', html: '<p>强一致是有代价的：跨分片事务要协调多个 DN、写 GTID、可能触发补偿，链路明显长于单分片事务。所以设计上要尽量让核心交易命中同一个分片——这也是分片键要选「业务高频、稳定」的原因。真正无法避免的跨片事务（转账、对账）才交给 GTM + 2PC + 补偿兜底。</p><p>补偿不是免费的：要解析 binlog、生成反向 SQL、再下发执行，期间数据处于「已提交但将被撤销」的中间态，所以反向语句必须幂等，链路上要有重试和可观测。</p>' },
      { h: '高频追问', html: '<ul><li><strong>GTID 和 MySQL 的 GTID 是一回事吗？</strong> 不是。MySQL GTID 标识复制流中的事务；这里是分布式事务的全局标识，由 GTM 统一分配，还兼做行上的全局锁。</li><li><strong>GTM 挂了怎么办？</strong> 主备部署，主故障自动切备；进一步用 GTM 集群按租户绑定，单个 GTM 切换只影响它绑定的租户。</li><li><strong>为什么不用 TCC / 消息最终一致？</strong> 那是应用层方案，要求业务改造成 Try/Confirm/Cancel 或自己做幂等；GoldenDB 想在数据库层对应用透明。</li><li><strong>补偿失败怎么办？</strong> 反向语句要可重试且幂等，极端情况人工介入；所以补偿链路本身必须可观测。</li></ul>' },
      { h: '易错点', html: '<ul><li>只答「两阶段提交」，讲不出提交失败后的处理。</li><li>把 GTID 说成 MySQL 复制用的 GTID。</li><li>说它是 TCC 或最终一致——官方口径是强一致。</li><li>忽略 GTID 隐含列，讲不清补偿靠什么定位到具体事务。</li></ul>' }
    ],
    sourceHints: [
      { title: 'GoldenDB 分布式数据库体系介绍（博客园）', url: 'https://www.cnblogs.com/smart-cloud/p/19863378', note: '按 2PC、补偿机制、GTID 三段讲分布式事务，是这道题的典型追问顺序' },
      { title: '金篆 GoldenDB GDCA 认证题库', url: 'https://www.toutiao.com/a7377600335885386292', note: '含「GTID 由 GTM 分配、用于定位回滚事务」等判断题' }
    ],
    refs: [
      { title: 'GoldenDB V6 技术白皮书 - 4.1 分布式事务', url: 'https://www.zte.com.cn/content/dam/zte-site/res-www-zte-com-cn/goldendb/250828%E5%86%85%E5%AE%B9%E6%9B%B4%E6%96%B0%E7%B4%A0%E6%9D%90/%E4%B8%AD%E5%85%B4%E9%80%9A%E8%AE%AFGoldenDB%E6%95%B0%E6%8D%AE%E5%BA%93V6%E6%8A%80%E6%9C%AF%E7%99%BD%E7%9A%AE%E4%B9%A6.pdf', supports: 'GTM 记录 GTID 与状态、GTID 隐含列、所有 DN 统一 COMMIT、DBAgent 解析 binlog 构造反向回滚语句、改进的两阶段提交、GTID 作为全局锁、批量申请释放' },
      { title: 'GoldenDB 分布式数据库产品页（中兴通讯）', url: 'https://zte.com.cn/china/solutions_latest/GoldenDB', supports: '「独创全局事务管理器实现对应用透明的分布式事务强一致性」' }
    ]
  },
  {
    id: 'goldendb-sharding',
    title: 'GoldenDB 的分片策略有哪些？分片键怎么选？',
    category: '数据库',
    date: '2026-12-02',
    time: '12:30',
    read: 7,
    hot: true,
    tags: ['GoldenDB', '分片策略', '分片键', '数据倾斜'],
    summary: '五种策略：哈希求均匀、范围适合时间数值、列表适合枚举、复制表消除跨节点 JOIN、多级分片应对多法人。分片键三原则是离散均匀、业务高频、稳定不变。',
    sections: [
      { h: '30 秒速答', html: '<p>官方列了五种：<strong>哈希</strong>、<strong>范围</strong>、<strong>列表</strong>、<strong>复制</strong>、<strong>多级分片</strong>。</p><ul><li>哈希：把数据均匀打散到各安全组，适合分片字段上的等值查询。</li><li>范围：按时间、日期、数值区间划分，适合按月/按天归档，但容易写出热点。</li><li>列表：按机构代码、地区代码这类枚举值划分。</li><li>复制：小表在每个节点存一份，消除跨节点 JOIN。</li><li>多级分片：最多 5 层分片规则，配合二级分区最多 7 层，典型场景是多法人隔离。</li></ul><p>分片键三原则：<strong>离散均匀</strong>（不倾斜）、<strong>业务高频</strong>（查询和关联都带它）、<strong>稳定不变</strong>（极少更新）。</p>' },
      { h: '展开：分片和分区的区别', html: '<p>分片是把一张表的数据按规则分布到<strong>不同节点</strong>，解决的是单机存不下、单节点扛不住；分区是在<strong>同一个节点内</strong>把表切成多个物理段，解决的是单表过大带来的管理和扫描成本。GoldenDB 两者都支持，并且可以叠加成多级：先按法人分片，再按时间分区。</p><p>分片键的选择面比想象中宽：官方说分片键和分区键支持主键、唯一索引、非唯一索引、全局分区索引和普通字段，索引可以建在任意列上。而且支持在线更换分片键、甚至 UPDATE 分片键，底层靠在线重分布完成。</p>' },
      { h: '场景与取舍', html: '<p>银行核心常见组合：账号哈希保证交易均匀，机构代码列表满足法人/分行隔离，日期范围做历史数据归档，参数表用复制。选错分片键的代价很大：用「状态」「性别」这种低基数列会导致严重倾斜；用「时间」做唯一分片键会让最新数据全落在一个分片，形成写热点。</p><p>复制表不是免费的：每个节点一份，写入要同步到所有节点，写放大明显，只适合不常改的小表。多级分片灵活但运维复杂，规则越深，跨片查询和重分布的成本越高。</p>' },
      { h: '高频追问', html: '<ul><li><strong>分片键能改吗？</strong> 能，官方支持在线更换分片键和 UPDATE 分片键，但要走数据重分布，代价不小，所以设计阶段就要定好。</li><li><strong>哈希分片一定均匀吗？</strong> 不一定。哈希只保证算法均匀，如果实际数据集中在少数值上，照样倾斜，要看数据的真实分布。</li><li><strong>为什么关联表要用相同分片策略？</strong> 分片策略一致，关联才能下推到 DN 本地执行；否则要拉到 CN 做跨节点关联，性能差很多。</li><li><strong>多级分片解决什么问题？</strong> 单层分片表达不了「先按法人、再按机构、再按时间」这类多维隔离需求。</li></ul>' },
      { h: '易错点', html: '<ul><li>把分片和分区混为一谈。</li><li>认为哈希一定不会倾斜。</li><li>用低基数或频繁更新的列做分片键。</li><li>只说复制表「查询快」，不提写入放大和一致性成本。</li></ul>' }
    ],
    sourceHints: [
      { title: 'GoldenDB 分布式数据库开发规范考试题（人人文库）', url: 'https://m.renrendoc.com/paper/537224430.html', note: '简答题直接问「分片键选择三大核心原则」，并给出主键与分片键关系的判断题' },
      { title: '金篆 GoldenDB GDCA 认证题库', url: 'https://www.dunling.com/13516.html', note: '含 distributed by / partition by 关键字、hash 分片是否均匀等题' }
    ],
    refs: [
      { title: 'GoldenDB V6 技术白皮书 - 4.2.4 数据分片功能', url: 'https://www.zte.com.cn/content/dam/zte-site/res-www-zte-com-cn/goldendb/250828%E5%86%85%E5%AE%B9%E6%9B%B4%E6%96%B0%E7%B4%A0%E6%9D%90/%E4%B8%AD%E5%85%B4%E9%80%9A%E8%AE%AFGoldenDB%E6%95%B0%E6%8D%AE%E5%BA%93V6%E6%8A%80%E6%9C%AF%E7%99%BD%E7%9A%AE%E4%B9%A6.pdf', supports: '哈希/范围/列表/复制/多级分片五类策略及适用场景、5 层分片规则与 7 层分片分区能力、分片键可用主键/唯一索引/普通字段、支持在线更换与 UPDATE 分片键' }
    ]
  },
  {
    id: 'goldendb-cross-shard-query',
    title: '跨分片查询为什么慢？全局索引和复制表怎么用？',
    category: '数据库',
    date: '2026-12-02',
    time: '12:25',
    read: 7,
    hot: false,
    tags: ['GoldenDB', '全局索引', '复制表', '执行计划'],
    summary: '不带分片键又没有全局索引，就只能下发所有分片、再由 CN 汇总，网络和内存都吃不消。优化手段是全局索引先定位分片、小表用复制策略、关联表分片策略对齐。',
    sections: [
      { h: '30 秒速答', html: '<p>如果查询列上没有可用的全局索引，CN 就无法判断数据在哪个分片，只能<strong>下发到所有分片</strong>，各 DN 本地执行后把结果回给 CN，由 CN 做汇总、排序、聚合。慢在三处：广播的网络开销、各分片的扫描量、CN 汇总时的内存和 CPU。</p><p>三个主要优化手段：<strong>全局索引</strong>先定位记录所在分片；<strong>复制表</strong>把小表复制到每个节点，消除跨节点 JOIN；<strong>关联表分片策略对齐</strong>，让 JOIN 能下推到 DN 本地做。</p>' },
      { h: '展开：全局索引解决什么', html: '<p>本地索引只能在一个分片内定位，跨分片就必须有个「全局目录」告诉你这行在哪个分片。GoldenDB 的全局索引就是干这个的：先查全局索引拿到分片信息，再把查询下发到正确的分片，最后用 DN 上的本地索引取数据。官方还支持全局唯一索引和全局二级分区索引，后者可以在不依赖主键和分区键的情况下建，对非分区键查询更友好。</p><p>创建索引是在线操作，不阻塞并发的 INSERT/UPDATE/DELETE；对分区做 truncate 或 drop 时，全局索引也不会失效。代价是写入时要同步维护索引，写放大和一致性成本都上去了，所以不能所有列都建全局索引。</p>' },
      { h: '场景与取舍', html: '<p>全局索引适合「查询频率高、过滤性强、写入不太频繁」的列，比如订单号查订单。如果某张表写多读少，建全局索引反而拖慢写入。复制表适合参数表、字典表这种不常改的小表；表一大，每个节点存一份的内存和同步成本都不可接受。</p><p>另一个常被忽略的点是结果集：跨分片查询的排序、分页、聚合都在 CN 做，深分页或大结果集很容易把 CN 的内存打满。这类查询要么改成分页游标，要么从业务上限制返回量。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么确认走了全分片扫描？</strong> 看执行计划。GoldenDB 支持分别输出 CN 侧和 DN 侧的执行计划，也能一起输出，配合 explain、hint、outline 分析。</li><li><strong>全局索引和本地索引的区别？</strong> 本地索引只在单个分片内有效；全局索引跨分片定位，本身也是一张分布式结构，需要额外维护。</li><li><strong>为什么不干脆每个列都建全局索引？</strong> 写入要同步维护，索引越多写越慢，存储和一致性成本也越高。</li><li><strong>复制表和全局索引能互相替代吗？</strong> 不能。复制表解决「小表被频繁关联」，全局索引解决「非分片键的快速定位」。</li></ul>' },
      { h: '易错点', html: '<ul><li>以为 CN 会把所有分片的数据拉到本地再算——它是下发查询、汇总结果。</li><li>忽略 CN 汇总阶段的排序和聚合开销。</li><li>说「加索引就一定快」，跨分片仍然要广播或走全局索引。</li><li>把复制表当成万能的读优化手段，不看写入成本。</li></ul>' }
    ],
    sourceHints: [
      { title: 'GoldenDB 分布式数据库开发规范考试题（人人文库）', url: 'https://m.renrendoc.com/paper/537224430.html', note: '把「查询不带分片键触发全分片扫描」「全局索引不能无限制创建」列为判断题' },
      { title: 'GoldenDB 整体架构解析（ITPUB）', url: 'https://blog.itpub.net/31444449/viewspace-3182474', note: '说明 CN 负责生成分布式执行计划并汇总结果，是理解跨片查询的基础' }
    ],
    refs: [
      { title: 'GoldenDB V6 技术白皮书 - 4.2.6 索引机制 / 4.2.12 执行计划', url: 'https://www.zte.com.cn/content/dam/zte-site/res-www-zte-com-cn/goldendb/250828%E5%86%85%E5%AE%B9%E6%9B%B4%E6%96%B0%E7%B4%A0%E6%9D%90/%E4%B8%AD%E5%85%B4%E9%80%9A%E8%AE%AFGoldenDB%E6%95%B0%E6%8D%AE%E5%BA%93V6%E6%8A%80%E6%9C%AF%E7%99%BD%E7%9A%AE%E4%B9%A6.pdf', supports: '全局索引跨分片定位、全局唯一索引与全局二级分区索引、建索引 online 不阻塞 DML、可分别查看 CN/DN 执行计划、hint 与 outline' }
    ]
  },
  {
    id: 'goldendb-high-availability',
    title: 'GoldenDB 的高可用是怎么做的？同城 RPO=0 靠什么？',
    category: '数据库',
    date: '2026-12-02',
    time: '12:20',
    read: 7,
    hot: true,
    tags: ['GoldenDB', '高可用', 'RPO', 'RTO', '两地三中心'],
    summary: '安全组内一主多备实时复制，主故障自动切换，官方口径 RTO<8s、RPO=0；副本可跨机房跨城市，支持同城双中心、两地三中心、多地多中心。',
    sections: [
      { h: '30 秒速答', html: '<p>靠三层：<strong>多副本</strong>、<strong>一致性复制</strong>、<strong>自动切换</strong>。每个安全组内一主多备，数据实时复制；主节点故障自动切到备节点。官方口径是<strong>故障自愈时间小于 8 秒、RPO=0</strong>。</p><p>部署上支持单数据中心、同城三中心、同城双中心、两地三中心、多地多中心。集群中任意<strong>小于副本半数</strong>的数据损坏不会导致数据丢失。CN、GTM、管理节点自身也都是主备或集群，整条链路没有单点。</p>' },
      { h: '展开：RPO=0 到底靠什么', html: '<p>RPO=0 意味着故障切换后一条已提交事务都不能丢，这要求提交前就确保数据已经在足够多的副本上。产品页的说法是「多地多中心保障数据高可靠，实现同城 RPO=0；增强的多数派协议实现一致性复制」。翻成工程语言：同城副本没收到，事务就不能算提交成功；只有多数派确认，才允许对外返回成功。</p><p>这也解释了为什么异地通常是异步的：跨城同步会把这些延迟直接加到交易 RT 上。所以「同城 RPO=0 + 异地异步」是常见组合，异地的 RPO 取决于复制延迟，不能笼统说三副本就一定零丢失。</p>' },
      { h: '场景与取舍', html: '<p>副本越多可靠性越高，但每次写都要同步到更多节点，写放大和网络开销上升。同城双中心能扛机房级故障，两地三中心再加一个异地灾备，成本也随之上去了。对银行核心，通常按业务安全等级选：A+ 类业务要求异地灾备，普通业务同城双中心就够。</p><p>切换快不等于无损：自动切换要防脑裂，需要仲裁或多数派机制；切过去之后还要考虑旧主恢复后怎么重新加入、数据怎么追平。</p>' },
      { h: '高频追问', html: '<ul><li><strong>RPO 和 RTO 分别是什么？</strong> RPO 是能容忍丢多少数据（越小越好，0 是不丢），RTO 是能容忍停多久（越小越好）。官方给的是 RPO=0、RTO<8s。</li><li><strong>备机读会不会读到旧数据？</strong> 同步复制下备机拿到的是已提交数据；如果配了异步或延迟复制，就可能读到旧值，读写分离要按业务容忍度配。</li><li><strong>怎么防脑裂？</strong> 靠多数派/仲裁，只有拿到足够副本确认的一侧才能继续提供写服务。</li><li><strong>GTM 和 CN 也要高可用吗？</strong> 要。GTM 主备加集群，CN 无状态多节点，管理节点也多节点部署。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 RPO 和 RTO 说反。</li><li>认为「三副本」必然 RPO=0，忽略跨城异步的情况。</li><li>只讲 DN 的高可用，漏掉 GTM、CN、管理节点。</li><li>把「自动切换」说成「业务无感」——切换期间连接会断，要有重连和重试。</li></ul>' }
    ],
    sourceHints: [
      { title: 'GoldenDB 分布式数据库金融级高可用架构设计理念（墨天轮）', url: 'http://www.modb.pro/db/2073944971108491264', note: '按 99.999% 可用性、RPO=0、快同步、两地三中心展开，是这道题的典型问法' },
      { title: '中信银行 GoldenDB 研发与应用实践问答（CSDN）', url: 'https://blog.csdn.net/enmotech/article/details/107703822', note: '现场追问 GTM 高可靠如何设计、同城 RPO 如何保证' }
    ],
    refs: [
      { title: 'GoldenDB V6 技术白皮书 - 3.3 可靠性方案设计', url: 'https://www.zte.com.cn/content/dam/zte-site/res-www-zte-com-cn/goldendb/250828%E5%86%85%E5%AE%B9%E6%9B%B4%E6%96%B0%E7%B4%A0%E6%9D%90/%E4%B8%AD%E5%85%B4%E9%80%9A%E8%AE%AFGoldenDB%E6%95%B0%E6%8D%AE%E5%BA%93V6%E6%8A%80%E6%9C%AF%E7%99%BD%E7%9A%AE%E4%B9%A6.pdf', supports: '四类节点均容忍单点故障、故障自愈 RTO<8S 且 RPO=0、支持单中心/同城三中心/同城双中心/两地三中心/多地多中心、任意小于副本半数的数据损坏不丢数据' },
      { title: 'GoldenDB 分布式数据库产品页（中兴通讯）', url: 'https://zte.com.cn/china/solutions_latest/GoldenDB', supports: '多地多中心同城 RPO=0、增强的多数派协议实现一致性复制与有序主备切换' }
    ]
  },
  {
    id: 'goldendb-scale-out',
    title: 'GoldenDB 在线扩容时，数据重分布是怎么做的？',
    category: '数据库',
    date: '2026-12-02',
    time: '12:15',
    read: 6,
    hot: false,
    tags: ['GoldenDB', '扩容', '数据重分布', '在线迁移'],
    summary: '后台迁移存量加日志回放追增量，智能过滤减少搬迁、多表并发提效，最后差距很小时短暂禁写（秒级），不影响读，做到业务基本无感知。',
    sections: [
      { h: '30 秒速答', html: '<p>扩容加的是数据节点或安全组，但数据不会自动跑过去，要做<strong>数据重分布</strong>：后台把存量数据从源分片迁到目标分片，同时用<strong>日志回放</strong>追平迁移期间的新写入，反复逼近，直到两边只差少量数据。</p><p>最后追平阶段会<strong>短暂禁写</strong>，官方说法是对在线业务影响秒级、不影响读服务。整个过程在 Insight 上可视化操作，支持暂停、继续、取消和失败重试。</p>' },
      { h: '展开：为什么能做到「业务无感知」', html: '<p>关键在于把「搬数据」拆成可并行的两段：存量走后台批量迁移，增量靠日志回放持续追。官方还做了三件优化：智能识别源分片和目标分片的信息，尽量少搬数据；支持多表并发重分布，避免关联表分片策略临时不一致导致 SQL 无法下推；用极限逼近和循环回放，把切换前的差距压到最小。</p><p>所以「无感知」不是全程无锁，而是把不可用的窗口从「几小时」压缩到「秒级禁写」。这个区别面试里很容易被追问。</p>' },
      { h: '场景与取舍', html: '<p>重分布不只为扩容：缩容、以及把关联表的分片策略调整一致（让 JOIN 能下推）也会用到。它支持任意分片策略之间的重分布，不要求设计初期就精确规划好未来分布，这是相对「预分片」方案的优势。</p><p>代价是实打实的：数据移动消耗网络和 IO，表越大、越热，窗口越长。生产上要选低峰期、控制并发度，并提前评估目标分片的容量，别搬完又满了。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么不能只改路由规则？</strong> 因为数据还在原分片，改完路由会查不到。必须先把数据搬过去，路由才能切。</li><li><strong>迁移期间的新写入怎么办？</strong> 记日志，迁移存量后回放增量，反复追平。</li><li><strong>最后的禁写窗口有多长？</strong> 官方口径是秒级，因为只在新旧分片差距很小时才禁写；具体取决于最后的差距和切换速度。</li><li><strong>中途失败怎么办？</strong> Insight 上可以暂停、继续、取消和重试，不用从头再来。</li></ul>' },
      { h: '易错点', html: '<ul><li>把扩容说成「加机器就完事」，漏掉重分布。</li><li>说重分布全程不加锁——最后追平阶段有秒级禁写。</li><li>以为只支持哈希分片之间的迁移，实际上支持任意分片策略之间。</li><li>只考虑搬数据，不评估目标分片容量和业务低峰窗口。</li></ul>' }
    ],
    sourceHints: [
      { title: '金篆 GoldenDB GDCA 认证题库', url: 'https://www.dunling.com/13516.html', note: '含「通用重分布哪个阶段会禁表」「hash 桶迁移与通用重分布的取舍」等题' },
      { title: 'GoldenDB 分布式数据库开发规范考试题（人人文库）', url: 'https://m.renrendoc.com/paper/537224430.html', note: '把「避免热点分片、批量操作轻量化」列为高并发开发规范，与扩容后的分布有关' }
    ],
    refs: [
      { title: 'GoldenDB V6 技术白皮书 - 4.3.3 数据重分布', url: 'https://www.zte.com.cn/content/dam/zte-site/res-www-zte-com-cn/goldendb/250828%E5%86%85%E5%AE%B9%E6%9B%B4%E6%96%B0%E7%B4%A0%E6%9D%90/%E4%B8%AD%E5%85%B4%E9%80%9A%E8%AE%AFGoldenDB%E6%95%B0%E6%8D%AE%E5%BA%93V6%E6%8A%80%E6%9C%AF%E7%99%BD%E7%9A%AE%E4%B9%A6.pdf', supports: '后台迁移与日志回放、智能过滤、多表并发、极限逼近与循环回放、仅少量差距时禁写且影响秒级不影响读、支持任意分片策略间重分布、Insight 可视化操作' }
    ]
  },
  {
    id: 'mq-why-and-cost',
    title: '为什么要用消息队列？引入 MQ 后又会带来哪些问题？',
    category: '消息队列',
    date: '2026-12-02',
    time: '13:30',
    read: 6,
    hot: true,
    tags: ['MQ', '解耦', '异步', '削峰'],
    summary: '用 MQ 只为一件事：把同步调用换成异步投递，换来解耦、异步、削峰；代价是可用性链路变长、一致性变难、复杂度上升。能背出代价，这题才算答完整。',
    sections: [
      { h: '30 秒速答', html: '<p>MQ 的价值就三个词：<strong>解耦、异步、削峰</strong>。解耦是上游不用知道下游是谁、有几个；异步是把非核心动作移出主流程，接口不用等；削峰是流量先落队列，下游按自己的处理能力匀速消费。</p><p>代价也是三条：<strong>可用性变差</strong>（多了一跳 Broker，它挂整条链路受影响）、<strong>一致性变难</strong>（本地事务和发消息不是一个原子操作）、<strong>复杂度上升</strong>（重复、丢失、乱序、积压都要自己兜）。所以面试里只答三个好处是半成品，答出代价才是完整答案。</p>' },
      { h: '展开：三个价值各自解决了什么', html: '<ul><li><strong>解耦</strong>：支付成功后只发一条「支付成功」事件，积分、库存、短信各自订阅。加一个新下游，支付系统一行代码都不用改。原来的写法是支付系统要依次调用这三个服务，每加一个就改一次代码、发一次版。</li><li><strong>异步</strong>：主流程只做「写库 + 发消息」，发券、发短信这些不影响用户看到结果的动作放到后台。接口 RT 从「累加所有下游耗时」变成「只算主流程」。</li><li><strong>削峰</strong>：秒杀峰值可能是数据库承受能力的几十倍，队列当缓冲池，下游按固定速率消费，把瞬时洪峰摊平成一段时间的高水位。这是「队列长度换稳定性」。</li></ul>' },
      { h: '场景与取舍', html: '<p>判断一个动作该不该走 MQ，问一句就够：<strong>这个动作失败，主流程能不能继续？</strong>能，就可以异步；不能（比如扣款结果必须立刻返回），就别异步。</p><ul><li>适合：下游非强实时、业务上可最终一致、有明显峰值、下游有多个。</li><li>不适合：同步查询类接口、要求强一致的资金操作、调用频率极低的场景。低频调用引入 MQ，等于用一套中间件换一次 RPC，运维成本完全不划算。</li></ul><p>用不用 MQ 也是一个架构权衡：线程池异步、定时任务补偿都能解决一部分「异步」需求，但它们解决不了跨进程、跨机房、一对多广播和削峰。反过来，如果你的问题只是「接口慢」，先看看是不是某个 RPC 该并行、该加缓存，别急着上中间件。</p>' },
      { h: '高频追问', html: '<ul><li><strong>不用 MQ 行不行？</strong>可以。单机内用线程池 + 内存队列，跨服务用同步调用加重试，峰谷差用限流。MQ 解决的是「跨进程 + 削峰 + 广播」这三件事的组合，缺一条就可以考虑更轻的方案。</li><li><strong>MQ 挂了怎么办？</strong>生产端要能降级：本地消息表落库后由定时任务补发，或者临时降级成同步调用、落本地文件。消费端要能停服不丢消息——消息还在 Broker 里，重启继续消费。</li><li><strong>消息发出去了，业务失败了怎么办？</strong>这是「本地事务和消息不一致」，三种解法：本地消息表（同一个库事务里写业务表和消息表，再异步发）、RocketMQ 事务消息（半消息 + 回查）、定时对账补偿。</li><li><strong>异步之后用户看到的结果变了吗？</strong>变了。接口返回成功只代表「请求已受理」，不代表下游做完了。前端要用「处理中」状态 + 轮询/推送，这是产品设计要跟着改的地方。</li></ul>' },
      { h: '易错点', html: '<ul><li>把「异步」说成「更快」。总耗时没变，只是主流程不再等；下游该花的时间一分没少。</li><li>忘了错误也被异步了。同步调用失败会抛异常，异步之后下游失败主流程根本不知道，必须有监控、重试、死信和对账。</li><li>所有链路都上 MQ。查询接口、强一致操作、低频调用都不适合，硬套只会让系统更难排查。</li><li>以为 MQ 天然不丢消息。可靠投递是配出来的，不是中间件送的。</li></ul>' }
    ],
    sourceHints: [
      { title: 'JavaGuide 面试突击版 - 消息队列面试题总结', url: 'https://interview.javaguide.cn/high-performance/message-queue-interview-questions.html', note: '把「为什么用 MQ、有什么缺点」列为消息队列开篇必答题' },
      { title: '消息队列面试高频题：从基础到 Kafka、RocketMQ、RabbitMQ', url: 'http://mp.weixin.qq.com/s?__biz=MzcwMDMxODU5MQ==&mid=2247483679&idx=1&sn=05a4263a6c312c2da7823ad30d6c09e4', note: '明确要求答出解耦/异步/削峰三个关键词后主动补可用性、复杂度、一致性三类代价' }
    ],
    refs: [
      { title: 'Azure Architecture Center - Queue-Based Load Leveling pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling', supports: '队列作为缓冲区把突发负载摊平、下游按可控速率消费的标准说法' },
      { title: 'Apache RocketMQ - 事务消息', url: 'https://rocketmq.apache.org/zh/docs/featureBehavior/04transactionmessage', supports: '本地事务与消息发送的一致性靠事务消息解决，官方给出的半消息 + 回查链路' }
    ]
  },
  {
    id: 'mq-message-loss',
    title: '如何保证消息不丢失？',
    category: '消息队列',
    date: '2026-12-02',
    time: '13:25',
    read: 7,
    hot: true,
    tags: ['MQ', '可靠性', 'acks', '持久化'],
    summary: '消息只在三个地方丢：生产端没确认就当成功、Broker 没落盘没副本、消费端提前 ack。三段各堵一次，缺一段都白搭。',
    sections: [
      { h: '30 秒速答', html: '<p>一条消息的生命周期只有三段，每段都有各自的丢法：</p><ul><li><strong>生产端</strong>：发出去了但 Broker 没收到，或者收到了没确认，生产者却当成成功。解法是等确认 + 失败重试。</li><li><strong>Broker 端</strong>：消息进了内存没落盘，或落盘了但机器挂了没有副本。解法是多副本 + 按需刷盘。</li><li><strong>消费端</strong>：业务还没处理完就先 ack/提交位点，处理到一半进程挂了，Broker 以为已消费。解法是处理完再确认。</li></ul><p>所以这题的标准答法是三段式，每段说清「默认情况下会怎么丢」和「怎么堵」，而不是只背一句「持久化 + 多副本 + 手动 ACK」。</p>' },
      { h: '展开：三端各自的具体手段', html: '<p><strong>生产端</strong>：Kafka 用 <code>acks</code> 控制确认级别。<code>acks=0</code> 不等确认（最快、最不安全）；<code>acks=1</code> 只等 leader 写入；<code>acks=all</code> 等当前 ISR 全部写入。官方文档特别提醒了一句很容易踩的坑：acks=all 只保证「当前 ISR 全部收到」，如果 ISR 只剩一个副本，写入照样成功，但那个副本再挂就丢了，所以要配合 <code>min.insync.replicas</code> 一起用。</p><p><strong>Broker 端</strong>，三家思路不一样：</p><ul><li>Kafka 靠<strong>副本</strong>而不是靠 fsync。官方设计文档写得很清楚：所有数据立即写入文件系统的持久日志，但不一定刷盘，本质上只是进了内核 page cache。所以单机断电会丢页缓存里没刷的部分，靠多副本兜住。</li><li>RocketMQ 靠<strong>刷盘策略 + 主从角色</strong>。官方最佳实践里 <code>flushDiskType</code> 默认是 ASYNC_FLUSH，可以配成 SYNC_FLUSH；官方原话是 SYNC_FLUSH 模式下 broker 保证在给生产者确认之前把消息刷盘。主从用 <code>brokerRole</code> 配成 SYNC_MASTER + SLAVE，可靠性要求高就用同步复制。</li><li>RabbitMQ 三件套：队列 durable、消息 delivery_mode=2、开 publisher confirms。缺一个都可能丢。</li></ul><p><strong>消费端</strong>：Kafka 关掉自动提交，业务处理完再 commit；RocketMQ 处理完返回 CONSUME_SUCCESS，别在拿到消息时就返回成功。反例是最常见的错误答案：把消息丢进内存队列就 ack，然后异步慢慢处理——进程一挂，内存里的全没了，Broker 还以为消费完了。</p>' },
      { h: '场景与取舍', html: '<p>三个端都做到最可靠，吞吐会明显下降：acks=all 要等多副本、同步刷盘要等磁盘、消费端串行确认会限制并发。所以要做分级：</p><ul><li><strong>资金/订单类</strong>：acks=all + min.insync.replicas=2 + 同步刷盘 + 消费端处理完再确认，再加对账兜底。</li><li><strong>日志/埋点类</strong>：acks=1 + 异步刷盘，允许丢，用吞吐换成本。</li></ul><p>判断标准只有一条：<strong>这条消息丢了，业务能不能靠对账或重放补回来？</strong>能补的，可靠性可以降级；补不回来的，才值得付出同步刷盘的代价。</p>' },
      { h: '高频追问', html: '<ul><li><strong>Kafka 不刷盘，断电不就丢了吗？</strong>会丢页缓存里还没落盘的部分，但 Kafka 的可靠性模型是「至少一个副本活着就不丢」。所以生产环境副本数 ≥2、min.insync.replicas ≥2，比纠结 fsync 更有效。</li><li><strong>acks=0/1/all 怎么选？</strong>0 是发了不管，用于可丢的监控数据；1 是 leader 写入即返回，兼顾吞吐；all 要等 ISR 全部写入，用于不能丢的业务。</li><li><strong>消费端处理成功但提交位点失败怎么办？</strong>会重复消费，所以可靠性做完必须配幂等。不丢和不重是两件事，只能靠 at-least-once + 幂等来同时满足。</li><li><strong>重试会不会把 Broker 打挂？</strong>会。重试要有退避和上限，超过上限进死信或告警，不要无限重试。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「Kafka 靠刷盘保证不丢」。官方明确不是，Kafka 的持久性靠副本，刷盘交给操作系统。</li><li>以为 acks=all 就万事大吉。ISR 缩到 1 时 acks=all 依然会丢，必须配 min.insync.replicas。</li><li>消费端「先 ack 再处理」，或者放进内存队列就 ack——这是面试官最爱抓的错。</li><li>RabbitMQ 只声明了 durable 队列，消息却没设持久化属性，重启照样丢。</li><li>只提「持久化」不提「多副本」。单机持久化挡不住磁盘损坏和机器宕机。</li></ul>' }
    ],
    sourceHints: [
      { title: '面试题：如何保证消息不丢失？处理重复消息？消息有序性？消息堆积处理？', url: 'https://cloud.tencent.com/developer/article/1897273', note: '把可靠性拆成生产、存储、消费三阶段，是这道题最主流的答法' },
      { title: '百度智能云 - 消息队列面试连环问：不丢失/重复/有序/堆积', url: 'https://cloud.baidu.com/article/3086516', note: '同一套四连问，确认「不丢失」是与重复消费、有序性并列的高频题' }
    ],
    refs: [
      { title: 'Apache Kafka Documentation - Design / Replication', url: 'https://kafka.apache.org/documentation/#replication', supports: '消息被 ISR 全部写入才算 committed；acks=all 只覆盖当前 ISR；min.insync.replicas 的作用与可用性代价' },
      { title: 'Apache Kafka Documentation - Design / Efficiency', url: 'https://kafka.apache.org/documentation/#efficiency', supports: '所有数据立即写入持久日志但不一定刷盘，本质是进内核 page cache' },
      { title: 'Apache RocketMQ - 基本最佳实践（Broker 配置）', url: 'https://rocketmq.apache.org/zh/docs/bestPractice/01bestpractice', supports: 'flushDiskType 默认 ASYNC_FLUSH、可配 SYNC_FLUSH 且在确认生产者之前刷盘；brokerRole 支持 SYNC_MASTER' }
    ]
  },
  {
    id: 'mq-idempotent-consume',
    title: '如何保证消息不被重复消费？',
    category: '消息队列',
    date: '2026-12-02',
    time: '13:20',
    read: 6,
    hot: true,
    tags: ['MQ', '幂等', '重复消费', 'at-least-once'],
    summary: 'MQ 默认就是 at-least-once，重复投递是设计前提而不是 bug。所以问题不是「怎么不重复投递」，而是「重复了业务不能出错」——消费端幂等。',
    sections: [
      { h: '30 秒速答', html: '<p>先纠正前提：主流 MQ 默认投递语义是 <strong>at-least-once</strong>（至少一次），Kafka 官方文档原话就是「Kafka guarantees at-least-once delivery by default」。重复的来源有三类：消费成功但提交位点/ack 失败、网络超时导致生产端重发、消费者重启后从旧位点重放。</p><p>既然投递侧保证不了「只来一次」，就只能让消费侧做到<strong>幂等</strong>：同一条消息处理一次和多次，最终结果一样。四种做法：数据库唯一索引兜底、状态机判断、去重表（和业务写在同一个事务里）、分布式锁 / SETNX。</p>' },
      { h: '展开：为什么会重复，以及幂等怎么做', html: '<p>Kafka 官方把投递语义分三种：at most once（可能丢、不重发）、at least once（不丢、可能重发）、exactly once（每条只处理一次）。默认是第二种。关键在于「处理」和「提交位点」不是一个原子操作——处理完、位点没提交就崩了，重启后这条消息会再来一次。</p><p>四种幂等手段，按可靠性从高到低：</p><ul><li><strong>唯一索引</strong>：最硬的一道。扣款流水号、订单号建唯一索引，重复插入直接失败，业务代码捕获后当成功处理。</li><li><strong>状态机</strong>：只允许合法跃迁。订单只能从「待支付」到「已支付」，已经是「已支付」的消息再进来直接忽略。这招对状态流转类业务最自然。</li><li><strong>去重表</strong>：消费前先插一条「消息已处理」记录，插入成功才执行业务。关键点：去重记录必须和业务写在<strong>同一个本地事务</strong>里，否则中间失败还是会出现「记录有了业务没做」或反之。</li><li><strong>分布式锁 / Redis SETNX</strong>：适合通知类、短时间窗口去重。锁只能防并发，防不了「隔了很久重放」，所以通常配一个较长的 TTL。</li></ul><p>另外要分清 Kafka 的「幂等生产者」解决的是什么：官方说明它靠 broker 给生产者分配 ID + 序列号去重，只保证<strong>生产端重发不会在日志里产生重复条目</strong>，不解决消费端重复。Kafka 的 exactly-once 也主要覆盖「读 Kafka - 处理 - 写回 Kafka」，写外部系统（数据库）仍要自己做幂等，官方也是这么说的。</p>' },
      { h: '场景与取舍', html: '<ul><li><strong>资金类</strong>（扣款、退款、发券）：唯一索引 + 状态机双保险，再配日终对账。这类业务宁可多写一道，不能靠概率。</li><li><strong>通知类</strong>（短信、推送）：Redis SETNX + 短 TTL 就够，重复发一条短信的代价可以接受。</li><li><strong>统计类</strong>（计数、埋点）：用「按消息 ID 去重 + 累加」或者干脆改成「按维度覆盖写」，把非幂等操作改造成幂等操作。</li></ul><p>取舍点在于成本：唯一索引和去重表都要多一次写库；Redis 方案快但不够持久。选哪种取决于「重复一次的业务损失有多大」。</p>' },
      { h: '高频追问', html: '<ul><li><strong>用 messageId 去重行不行？</strong>要小心。生产端重试同一个批次时 ID 通常不变，但业务侧重发（比如定时补偿任务重新构造消息）ID 就变了，去重失效。用<strong>业务唯一键</strong>（订单号、流水号）比用消息 ID 可靠。</li><li><strong>「先查再处理」有什么问题？</strong>并发下有窗口：两个消费者同时查都说没处理过，然后都执行。所以查询式去重必须配唯一索引或分布式锁兜底。</li><li><strong>去重表会不会撑爆？</strong>会。按时间分区、定期归档，或者干脆把去重逻辑合并进业务表（业务表本身的唯一键就是去重表）。</li><li><strong>Kafka 开了幂等生产者还需要业务幂等吗？</strong>需要。它只覆盖生产端到日志这一段。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「配置一下就能保证不重复」。这是把 at-least-once 说成了 exactly-once。</li><li>用自增 ID 或时间戳当幂等键，天然不唯一。</li><li>去重记录和业务写入不在同一个事务，中间失败就出现状态不一致。</li><li>只说「用 Redis 去重」，不说 Redis 挂了或 key 过期后怎么办。</li><li>把「幂等」理解成「加锁」。锁解决并发，不解决重放。</li></ul>' }
    ],
    sourceHints: [
      { title: '面试题：如何保证消息不丢失？处理重复消息？消息有序性？消息堆积处理？', url: 'https://cloud.tencent.com/developer/article/1897273', note: '重复消费与不丢失、有序、堆积并列为 MQ 四大连环问' },
      { title: '消息队列面试高频题：从基础到 Kafka、RocketMQ、RabbitMQ', url: 'http://mp.weixin.qq.com/s?__biz=MzcwMDMxODU5MQ==&mid=2247483679&idx=1&sn=05a4263a6c312c2da7823ad30d6c09e4', note: '明确把「at-least-once 是默认语义、幂等是唯一可靠解」作为标准答法' }
    ],
    refs: [
      { title: 'Apache Kafka Documentation - Message Delivery Semantics', url: 'https://kafka.apache.org/documentation/#semantics', supports: '三种投递语义定义；默认 at-least-once；幂等生产者靠 producer ID + 序列号去重；exactly-once 的适用范围' },
      { title: 'Apache Kafka Documentation - Design', url: 'https://kafka.apache.org/documentation/#design', supports: '消费位点提交与处理顺序决定了 at-most-once / at-least-once 的差别' }
    ]
  },
  {
    id: 'mq-ordering',
    title: '如何保证消息的顺序性？',
    category: '消息队列',
    date: '2026-12-02',
    time: '13:15',
    read: 6,
    hot: true,
    tags: ['MQ', '顺序消息', '分区', 'MessageGroup'],
    summary: '全局有序几乎没人真需要，代价是单分区单消费者。业务要的是「同一业务键有序」：按 key 进同一分区/队列，消费端对该分区串行处理。',
    sections: [
      { h: '30 秒速答', html: '<p>先把问题拆成两级：</p><ul><li><strong>全局有序</strong>：整个 Topic 所有消息严格 FIFO。只能一个分区 + 一个消费者串行处理，吞吐直接砍到底，绝大多数业务不需要。</li><li><strong>局部有序</strong>（多数场景要的）：同一个业务键的消息有序，比如同一订单的「创建→支付→关闭」。做法是把 key 哈希到同一分区/队列，再让这个分区串行消费。</li></ul><p>完整答案要覆盖三件事：<strong>发送侧路由到同一分区</strong>、<strong>存储侧同一队列</strong>、<strong>消费侧串行处理</strong>。缺任何一个环节，顺序都会断。</p>' },
      { h: '展开：三家分别怎么保证', html: '<p><strong>Kafka</strong>：官方设计文档写的是生产者可以指定 key，用 key 哈希到分区。同一个 key 落同一个 partition，而 partition 内是追加写、天然有序；消费侧一个分区同一时刻只分配给组内一个消费者，所以只要消费逻辑不在内部开线程池打乱顺序，分区内就是有序的。</p><p><strong>RocketMQ</strong>：官方 5.x「顺序消息」文档把顺序性拆成生产顺序性和消费顺序性。生产侧必须满足两个条件：<strong>单一生产者</strong>（不同生产者之间无法判定先后）、<strong>串行发送</strong>（多线程并行发送也无法判定先后）。满足后，相同 MessageGroup 的消息按发送顺序存进同一队列。消费侧要求按「接收-处理-应答」串行处理；顺序消息消费失败重试时，后续消息<strong>不可被消费</strong>，必须等前面这条处理完。</p><p><strong>RabbitMQ</strong>：没有分区概念，队列本身是 FIFO。要顺序就是单队列单消费者，且不能有并发消费和重投递打乱。</p>' },
      { h: '场景与取舍', html: '<ul><li>订单状态流转：按 orderId 做 key。</li><li>Binlog 增量同步：按表 + 主键，保证同一条记录的变更按序重放。</li><li>撮合/竞价：同一标的的委托按时间序，RocketMQ 官方文档里举的就是这个例子。</li></ul><p>取舍很清楚：<strong>有序范围越窄，并发越高</strong>。按 orderId 分区，理论上可以有几万个并行单元；一旦要求全局有序，就退化成单线程。所以面试里主动说「先问业务到底哪部分要顺序」，比直接背「单分区单消费者」高一档。</p>' },
      { h: '高频追问', html: '<ul><li><strong>扩分区会不会破坏顺序？</strong>会。key 哈希取模的分区数变了，同一个 key 会被路由到新分区；切换期间新旧分区里可能同时存在该 key 的消息。所以扩容要挑低峰、评估在途消息。</li><li><strong>消费失败重试怎么保序？</strong>RocketMQ 顺序消费会自动阻塞后续消息；Kafka 没有这个能力，需要业务自己把失败消息放本地重试队列、或暂停该分区消费，不能让后面的消息先过。</li><li><strong>消费端开线程池会不会乱序？</strong>会，除非按 key 分发到固定线程（同一个 key 永远落同一个 worker）。</li><li><strong>生产端多线程发送有问题吗？</strong>RocketMQ 官方明确：多线程并行发送时，不同线程产生的消息无法判定先后顺序。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「Kafka 保证全局有序」——它只保证分区内有序。</li><li>只做了发送有序，忘了消费端并发把顺序打乱。</li><li>为了「保险」要求全局有序，把吞吐压到个位数还不自知。</li><li>分区扩容后没评估 key 重分布对顺序的影响。</li><li>把 RabbitMQ 的「单队列单消费者」当成唯一方案，实际可以用多队列 + 按业务键路由来换并发。</li></ul>' }
    ],
    sourceHints: [
      { title: 'JavaGuide 面试突击版 - 消息队列面试题总结', url: 'https://interview.javaguide.cn/high-performance/message-queue-interview-questions.html', note: '把「全局有序 vs 部分有序」和「同 key 进同分区」作为标准答法' },
      { title: '面试题：如何保证消息不丢失？处理重复消息？消息有序性？消息堆积处理？', url: 'https://cloud.tencent.com/developer/article/1897273', note: '顺序性与不丢失、重复、堆积同属四大高频连环问' }
    ],
    refs: [
      { title: 'Apache RocketMQ - 顺序消息', url: 'https://rocketmq.apache.org/zh/docs/featureBehavior/03fifomessage', supports: '顺序性由 MessageGroup 判定；生产侧要求单一生产者 + 串行发送；消费侧串行处理；重试时后续消息阻塞；不同生产者之间无法判定先后' },
      { title: 'Apache Kafka Documentation - Design / The Producer', url: 'https://kafka.apache.org/documentation/#design', supports: '生产者可指定 key 并哈希到分区，同一 key 落同一分区' }
    ]
  },
  {
    id: 'mq-backlog',
    title: '消息积压怎么处理？',
    category: '消息队列',
    date: '2026-12-02',
    time: '13:10',
    read: 6,
    hot: true,
    tags: ['MQ', '消息积压', '扩容', '分区'],
    summary: '先定位是消费太慢、消费卡在重试、还是生产突增，再决定扩消费、扩分区还是丢弃。扩容必须同时扩分区，否则新加的消费者分不到分区。',
    sections: [
      { h: '30 秒速答', html: '<p>积压 = 生产速率持续大于消费速率。处理顺序固定三步：</p><ul><li><strong>先定位</strong>：看消费 TPS、消费失败率、单条处理耗时、消费线程是否打满、下游（DB/接口）是不是瓶颈。</li><li><strong>再分类</strong>：是消费逻辑慢、毒消息反复重试，还是生产突然放量。三种原因的解法完全不同。</li><li><strong>最后动手</strong>：扩消费者（必须同时扩分区/队列）、优化消费逻辑（批量、异步、去慢 SQL）、或临时转储 + 丢弃非核心消息。</li></ul><p>最容易答错的一句是「加机器」——在 Kafka/RocketMQ 里，消费者数量超过分区/队列数，多出来的消费者就是空转。</p>' },
      { h: '展开：三类原因和解法', html: '<p><strong>原因一：消费逻辑慢。</strong>典型是单条消息里同步调 RPC、逐条写库、大事务。解法是批量消费（一次拉一批、批量 insert/update）、把非核心动作再异步、优化慢 SQL 和索引。RocketMQ 官方最佳实践里专门有一节讲「提高消费并行度」和「批量方式消费」。</p><p><strong>原因二：毒消息反复重投。</strong>某条消息必然失败（脏数据、依赖的服务一直报错），重试队列越堆越多。这时候扩消费者没用，只会让同一条消息被更多次重试。要先看消费失败率，把这类消息挑出来进死信或人工处理。</p><p><strong>原因三：生产突增。</strong>大促、补数据、上游 bug 循环发送。要么入口限流，要么下游临时扩容顶过去。</p><p>扩容的正确姿势：Kafka 一个分区同一时刻只能给组内一个消费者，所以消费者数上限就是分区数；RocketMQ 同理受队列数限制，但可以额外调大消费线程数。真要扩，先扩分区/队列，再加实例——注意扩分区会改变 key 的哈希分布，影响顺序性。</p>' },
      { h: '场景与取舍', html: '<p>按紧急程度选方案：</p><ul><li><strong>几小时内必须清空</strong>：新建一个分区数更多的 Topic，写个搬运消费者把积压消息转进去，然后用多倍消费者并行消费。代价是要多写一个临时程序，且顺序性会丢。</li><li><strong>可以等一两天</strong>：扩分区 + 扩消费者，让消费能力线性增长。前提是顺序性可以接受重分布。</li><li><strong>实在顶不住</strong>：丢弃非核心消息（比如日志、埋点），只保核心业务，丢弃处必须留痕 + 报警，事后能补的补。</li></ul><p>还有一个常被忽略的点：<strong>消息保留时长</strong>。积压太久可能触发过期删除，这时候要先确认保留策略，必要时临时延长，别一边清积压一边丢数据。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么加了机器 TPS 没涨？</strong>消费者数超过分区数，多出来的在空转；或者瓶颈根本不在消费端，而在数据库连接数、下游接口 RT。</li><li><strong>扩分区有什么代价？</strong>key 重分布破坏同 key 同分区、文件句柄和元数据变多、Leader 选举变慢、端到端延迟上升。分区数只能增不能减，上线前要按峰值估好。</li><li><strong>消费线程数调大就行吗？</strong>要区分「拉取线程」和「业务线程」。RocketMQ 可以调消费线程池，但下游 DB 扛不住时只是把压力往后挪。Azure 架构中心对这个现象有句很准的总结：不限下游聚合速率的自动扩容，只是把过载转移到下游依赖。</li><li><strong>积压时能直接重置位点吗？</strong>能，但等于跳过一批消息，必须确认业务可接受，并且记录跳过范围以便事后补偿。</li></ul>' },
      { h: '易错点', html: '<ul><li>只扩消费者不扩分区，扩容无效还不自知。</li><li>不看消费失败率就扩容，毒消息被重试更多次，反而更糟。</li><li>直接丢弃消息不留痕，事后无法补救也无法解释。</li><li>忽略消息保留时长，清积压的过程中把老消息等过期了。</li><li>把积压当成纯容量问题。多数积压是某条慢 SQL 或某个下游接口拖垮的。</li></ul>' }
    ],
    sourceHints: [
      { title: '面试题：如何保证消息不丢失？处理重复消息？消息有序性？消息堆积处理？', url: 'https://cloud.tencent.com/developer/article/1897273', note: '明确给出「先定位消费慢的原因，再批量/扩队列+扩消费者」的处理顺序' },
      { title: '消息队列面试高频题：从基础到 Kafka、RocketMQ、RabbitMQ', url: 'http://mp.weixin.qq.com/s?__biz=MzcwMDMxODU5MQ==&mid=2247483679&idx=1&sn=05a4263a6c312c2da7823ad30d6c09e4', note: '把积压处理列为 Kafka 篇和 RocketMQ 篇各自的固定追问' }
    ],
    refs: [
      { title: 'Apache RocketMQ - 基本最佳实践（消费建议）', url: 'https://rocketmq.apache.org/zh/docs/bestPractice/01bestpractice', supports: '提高消费并行度、批量方式消费、跳过非重要消息等官方给出的消费端优化手段' },
      { title: 'Apache Kafka Documentation - Design / The Consumer', url: 'https://kafka.apache.org/documentation/#design', supports: '消费者按 offset 拉取、可回退重放，决定了积压处理与位点重置的语义' }
    ]
  },
  {
    id: 'kafka-high-throughput',
    title: 'Kafka 为什么这么快？',
    category: '消息队列',
    date: '2026-12-02',
    time: '13:05',
    read: 7,
    hot: true,
    tags: ['Kafka', '零拷贝', 'Page Cache', '顺序写'],
    summary: '六件事叠加：顺序追加写、Page Cache、sendfile 零拷贝、批量 + 压缩、分区并行、稀疏索引。单看每一项都不稀奇，合起来才有量级差。',
    sections: [
      { h: '30 秒速答', html: '<p>Kafka 的快是一套组合拳，按数据流顺序记最不容易漏：</p><ul><li><strong>写</strong>：只追加不修改，顺序写磁盘，避开随机 I/O。</li><li><strong>存</strong>：写进操作系统的 Page Cache，不自己管内存，也不急着刷盘。</li><li><strong>发</strong>：消费时用 sendfile 零拷贝，数据从页缓存直达网卡，不经过用户态。</li><li><strong>省</strong>：生产端攒批、整批压缩，减少请求次数和字节数。</li><li><strong>并</strong>：分区并行，把单机上限变成集群上限。</li><li><strong>找</strong>：稀疏索引快速定位，不用扫全量日志。</li></ul><p>答题时最好带一句取舍收尾：这些优化都是拿「消息只能追加、消费靠 offset 顺序读」换来的，所以它擅长吞吐，不擅长复杂路由和低延迟业务语义。</p>' },
      { h: '展开：每项到底省了什么', html: '<p><strong>顺序写</strong>：官方设计文档给了一组很有说服力的数字——线性写在 6 块 7200 转 SATA 的 RAID-5 上约 600MB/s，随机写只有约 100kB/s，差 6000 倍。Kafka 把消息只追加到日志末尾，让所有写都变成线性写。</p><p><strong>Page Cache</strong>：官方思路是「不自己在进程里缓存，全部交给操作系统」。所有数据立即写入文件系统的持久日志，但不一定刷盘，本质上就是进了内核页缓存。好处是 32GB 的机器能用到 28–30GB 缓存且没有 GC 代价，进程重启缓存还是热的。</p><p><strong>零拷贝</strong>：传统路径是「磁盘→页缓存→用户缓冲区→socket 缓冲区→网卡」，官方数的是四次拷贝、两次系统调用。用 sendfile 后，数据从页缓存直接送到网络，只剩最后一次到网卡的拷贝。官方还特别注明：<strong>开启 SSL 时不用 sendfile</strong>，因为 TLS 库在用户态。</p><p><strong>批量 + 压缩</strong>：协议层有 message set 的概念，一批消息一次网络往返、一次落盘；压缩支持 GZIP、Snappy、LZ4、Zstd，而且压缩批次在 broker 上原样落盘、原样发给消费者，broker 不做解压再压缩。</p><p><strong>分区并行</strong>：Topic 切多个 partition 分散到多台 broker，生产和消费都能横向扩。</p><p><strong>稀疏索引</strong>：每个 segment 配一个索引文件，按 offset 二分定位到大致位置再顺序扫，不用全文件遍历。</p>' },
      { h: '场景与取舍', html: '<p>这套设计有明确的适用边界：</p><ul><li>为了吞吐牺牲了延迟：<code>linger.ms</code> 攒批就是在等更多消息，调大吞吐上去了、单条延迟也上去了。</li><li>「不刷盘」意味着单机断电会丢页缓存里的数据，可靠性靠副本而不是 fsync。</li><li>只追加、按 offset 读，决定了它没有原生的延迟消息、复杂的路由规则、按内容过滤。</li></ul><p>所以「Kafka 快」不是无条件的快，是「在日志型负载下快」。拿它做低延迟的 RPC 或复杂路由，优势立刻就没了。</p>' },
      { h: '高频追问', html: '<ul><li><strong>零拷贝到底省了几次拷贝？</strong>官方口径：传统 4 次拷贝 + 2 次系统调用，sendfile 之后只剩最后一次到 NIC 的拷贝。</li><li><strong>为什么不用 mmap 写数据？</strong>写走文件追加，索引才用 mmap 这类内存映射。把 mmap 当成 Kafka 写数据的手段是常见误答。</li><li><strong>数据到底在内存还是磁盘？</strong>在页缓存里，由操作系统决定何时刷盘。所以「消费追得上时磁盘几乎没有读」。</li><li><strong>页缓存和 JVM 堆比好在哪？</strong>不占堆、不受 GC 影响、重启后缓存仍然有效。</li></ul>' },
      { h: '易错点', html: '<ul><li>说 Kafka 把消息放在 JVM 堆里缓存——它刻意避开堆。</li><li>说零拷贝在任何配置下都生效——SSL 下官方明确不启用。</li><li>把「不刷盘」等同于「不可靠」——可靠性由副本承担，这是设计选择。</li><li>只背「顺序写 + 零拷贝」两条，漏掉批量、压缩、分区并行、稀疏索引。</li><li>把快归因于「用了磁盘所以慢不了」，没说清顺序写和随机写的量级差。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Kafka 面试题与答案（GitHub 题集）', url: 'https://github.com/KosAIGoLa/php-interview-and-answser/blob/main/kafka.md', note: '把「顺序写、零拷贝、页缓存、批量、分区并发」列为 Kafka 高性能的标准五条' },
      { title: '面试官问：Kafka 为什么速度那么快？', url: 'https://openeuler.csdn.net/6ac671ccad85947e68ce51c8.html', note: '整理出「日志结构 + Page Cache + 零拷贝 + 批处理压缩 + 分区并行 + 稀疏索引 + Reactor」的完整链条' }
    ],
    refs: [
      { title: 'Apache Kafka Documentation - Design / Efficiency', url: 'https://kafka.apache.org/documentation/#efficiency', supports: '线性写 600MB/s 与随机写 100kB/s 的对比；页缓存策略；sendfile 的四次拷贝到一次；SSL 下不启用 sendfile；批量与压缩算法' },
      { title: 'Apache Kafka Documentation - Design / The Log', url: 'https://kafka.apache.org/documentation/#log', supports: '分区日志分段、索引与按 offset 定位的存储模型' }
    ]
  },
  {
    id: 'kafka-isr-hw-leo',
    title: 'Kafka 的 ISR、HW、LEO 分别是什么？',
    category: '消息队列',
    date: '2026-12-02',
    time: '13:00',
    read: 7,
    hot: true,
    tags: ['Kafka', 'ISR', 'HW', '副本'],
    summary: 'ISR 是和 leader 保持同步的副本集合，只有 ISR 里的副本能当选 leader；LEO 是副本日志末尾的下一个 offset；HW 是已提交的位置，消费者只能读到 HW 之前。',
    sections: [
      { h: '30 秒速答', html: '<p>三个概念一句话各自定义：</p><ul><li><strong>ISR</strong>（In-Sync Replicas）：与 leader 保持「足够同步」的副本集合，包含 leader 自己。只有 ISR 中的副本才有资格被选为新 leader。</li><li><strong>LEO</strong>（Log End Offset）：每个副本日志末尾的下一个写入位置。leader 的 LEO 是它写到哪，follower 的 LEO 是它同步到哪。</li><li><strong>HW</strong>（High Watermark）：已提交位置，取 ISR 中所有副本都复制到的那个 offset。消费者<strong>只能读到 HW 之前的消息</strong>。</li></ul><p>串起来一句：消息写进 leader 后，要等 ISR 全部复制到，HW 才推进，消费者才看得见；没到 HW 的消息即使存在，也不算提交，leader 挂了可能被截掉。</p>' },
      { h: '展开：官方原文和推进机制', html: '<p><strong>ISR 的判定</strong>：官方设计文档说，broker 要满足两个条件才算 in sync——和 controller 保持活跃会话以接收元数据更新；作为 follower 要复制 leader 的写入且不能落后太多。任一条件不满足就会被移出 ISR。落后多少算「太多」由 <code>replica.lag.time.max.ms</code> 控制。</p><p><strong>committed 的定义</strong>：官方原文是「只有当分区的所有 ISR 副本都把这条消息应用到自己的日志后，这条消息才算 committed」。同一段还给了一句关键保证：只要还有至少一个 ISR 副本活着，已提交的消息就不会丢。</p><p><strong>消费者可见性</strong>：官方明确「只有已提交的消息才会交给消费者」，所以消费者不用担心里面有消息会因为 leader 故障而消失。</p><p><strong>HW 怎么推进</strong>：KIP-101 描述了机制——follower 拉取消息，下一轮 RPC 确认收到，leader 看到其他副本也确认后就推进 HW，再通过 fetch 响应把 HW 回传给 follower。也就是说 HW 由 leader 维护、按 RPC 轮次传播，不是 follower 自己算的。</p><p>这里有个容易被忽略的点：<strong>Kafka 官方设计文档和协议文档都没有给 HW 和 LEO 下正式定义句</strong>，官方只讲了等价的「committed / 消费者只能读已提交」语义。这两个词是协议和源码层的概念，面试时能说清这一点，比背一句「HW 就是最小 LEO」更有说服力。</p>' },
      { h: '场景与取舍', html: '<p>这两个配置决定了一致性和可用性怎么平衡，官方都写了代价：</p><ul><li><code>min.insync.replicas</code>：ISR 低于这个数就拒绝写入。官方原话是提高它能降低丢消息概率，但会降低可用性——ISR 掉到阈值以下时分区直接不可写。</li><li><code>unclean.leader.election.enable</code>：默认 false（0.11 起 Kafka 优先等一个一致的副本回来）。打开后允许非 ISR 副本当 leader，换取可用性，代价是可能丢已写入的数据。</li></ul><p>所以生产环境常见的组合是：副本数 3、min.insync.replicas=2、acks=all、unclean leader election 关闭。这套配置能容忍挂一台，挂两台就停下来不写——宁可不可用，不可丢数据。</p>' },
      { h: '高频追问', html: '<ul><li><strong>HW 等于 ISR 里最小的 LEO 吗？</strong>本质上是「所有 ISR 都复制到的位置」，社区常用这句话解释，但严格说 HW 是 leader 维护、通过 fetch 响应传播的，传播有延迟。KIP-101 讲的就是这个时滞带来的问题。</li><li><strong>为什么需要 leader epoch？</strong>KIP-101 指出：follower 重启时按自己记录的 HW 截断日志，如果紧接着发生快速换主，一条已提交的消息可能被截掉，造成永久丢失。改用 leader epoch 让 leader 告诉 follower 该截到哪，就不会误删。</li><li><strong>ISR 越大越安全吗？</strong>不是。ISR 大意味着要等更多副本确认，写延迟更高；而且 min.insync.replicas 卡住时更容易不可写。</li><li><strong>follower 落后了会怎样？</strong>被踢出 ISR，进 OSR；追上来后重新加入。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「HW 就是 leader 的 LEO」。那样的话 leader 一写消费者就能读到，但那条消息还没被副本确认，leader 挂掉就会消失。</li><li>把 ISR 说成「所有副本」。所有副本是 AR，ISR 只是其中同步的那部分。</li><li>以为 ISR 越多越可靠，忽略写延迟和可用性代价。</li><li>说「Kafka 官方文档明确定义了 HW 和 LEO」——实际没有，这是源码和协议层的说法。</li><li>把 unclean election 当成性能优化项，它是拿一致性换可用性的开关。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Kafka 面试题与答案（GitHub 题集）', url: 'https://github.com/KosAIGoLa/php-interview-and-answser/blob/main/kafka.md', note: '把 AR/ISR/OSR、HW、LEO 列为 Kafka 副本机制必问三件套' },
      { title: '小红书面试真题 - Kafka 持久化机制与 ISR 原理', url: 'https://devpress.csdn.net/v1/article/detail/158320769', note: '确认 ISR 与 HW 是真实出现在面试里的追问点，且常被追问「HW 怎么保证不丢」' }
    ],
    refs: [
      { title: 'Apache Kafka Documentation - Design / Replication', url: 'https://kafka.apache.org/documentation/#replication', supports: 'ISR 定义与两个 in-sync 条件；committed 的定义；只有 committed 消息对消费者可见；ISR 任一存活即不丢；min.insync.replicas 与 unclean.leader.election 的取舍' },
      { title: 'KIP-101 - Alter Replication Protocol to use Leader Epoch rather than High Watermark for Truncation', url: 'https://cwiki.apache.org/confluence/display/KAFKA/KIP-101+-+Alter+Replication+Protocol+to+use+Leader+Epoch+rather+than+High+Watermark+for+Truncation', supports: 'HW 由 leader 推进并经 fetch 响应回传；按 HW 截断在快速换主时会丢已提交消息；leader epoch 的替代方案' }
    ]
  },
  {
    id: 'rocketmq-transaction-message',
    title: 'RocketMQ 的事务消息是怎么实现的？',
    category: '消息队列',
    date: '2026-12-02',
    time: '12:55',
    read: 7,
    hot: true,
    tags: ['RocketMQ', '事务消息', '半消息', '回查'],
    summary: '半消息 + 本地事务 + 回查。先发一条消费者看不见的半消息，本地事务成功发 Commit、失败发 Rollback；Broker 长时间收不到二次确认就回查生产者。',
    sections: [
      { h: '30 秒速答', html: '<p>它要解决的是「本地事务成功了，消息却没发出去」这个不一致窗口。流程三步：</p><ul><li><strong>发半消息</strong>：生产者先发一条消息给 Broker，Broker 持久化成功后回 ACK，但这条消息被标记为「暂不能投递」，消费者看不见。</li><li><strong>执行本地事务</strong>：生产者拿到 ACK 后才执行本地事务（扣款、下单），成功就发 Commit、失败就发 Rollback。Commit 后消息才对消费者可见。</li><li><strong>回查兜底</strong>：如果 Broker 迟迟收不到二次确认，或者收到 Unknown，就主动回查生产者，由生产者查本地事务的最终状态再确认一次。</li></ul><p>一句话总结：<strong>它不保证「一定成功」，只保证「最终一致」</strong>——要么本地事务和消息都成功，要么都失败，中间的不确定状态靠回查收敛。</p>' },
      { h: '展开：官方流程里的关键细节', html: '<p>官方 5.x 文档对生命周期的描述值得逐条记住：</p><ul><li><strong>半消息存在哪</strong>：不是普通存储，而是先存到「事务存储系统」，等第二阶段结果明确后再重新写入普通存储。这就是它对消费者不可见的原因——还没进正常的投递路径。</li><li><strong>Commit 与 Rollback 的差别</strong>：Commit 是把半消息重新写成一条正常消息并投递给消费者；Rollback 是回滚，这条消息永远不会被投递。</li><li><strong>什么时候触发回查</strong>：断网、生产者重启导致二次确认丢失，或者二次确认结果是 Unknown，服务端经过固定时间后会向生产者集群中任一实例发起回查。</li><li><strong>回查的时间参数</strong>（官方「参数约束和建议」页）：事务异常检查间隔默认 60 秒；半事务消息第一次回查时间默认取这个间隔，该参数最大不超过 1 小时；半事务消息最大超时时长默认 <strong>4 小时且不支持自定义修改</strong>，超过仍没有结果就强制回滚。</li></ul><p>这里要纠正一个流传很广的说法：网上很多题解写「回查 15 次后自动回滚」。那是旧版 4.x 客户端参数的口径，5.x 官方文档给的是「4 小时超时强制回滚」。答题时说官方口径更稳，最多补一句「早期版本有回查次数上限」。</p>' },
      { h: '场景与取舍', html: '<p>和数据库的 2PC 比，它的取舍很鲜明：</p><ul><li><strong>不阻塞</strong>：2PC 在 prepare 阶段要锁资源等协调者；事务消息先落半消息，本地事务自己跑，没有全局锁。</li><li><strong>异步补偿</strong>：2PC 靠协调者同步推进，它靠回查异步收敛，所以是最终一致而不是强一致。</li><li><strong>业务侵入小</strong>：只需实现一个「查本地事务状态」的接口，不用引 XA。</li></ul><p>适合：本地事务成功后必须可靠触发下游，比如下单成功要扣库存、发券、加积分。<strong>不适合</strong>：要求强一致的资金转账（应该走 TCC 或分布式事务框架），或者下游必须立刻成功的场景（那还是同步调用）。</p><p>还有个常被拿来对比的方案是<strong>本地消息表</strong>：业务表和消息表在同一个库事务里写，再由定时任务扫表发送。它不依赖 MQ 的高级特性，任何 MQ 都能用，代价是多一张表 + 一个扫描任务 + 需要处理重复发送。</p>' },
      { h: '高频追问', html: '<ul><li><strong>半消息为什么消费者看不到？</strong>因为它被单独存进事务存储系统，没有进入正常的投递队列，消费组根本没订阅到它。</li><li><strong>生产者怎么知道本地事务的结果？</strong>回查时执行你实现的 checkLocalTransaction，去查业务表或本地事务表的状态。所以本地事务必须留下可查的痕迹，不能只存在于内存变量里。</li><li><strong>一直 Unknown 怎么办？</strong>到达半消息最大超时（4 小时）后强制回滚，同时应该配告警——大量回滚说明本地事务实现或依赖有问题。</li><li><strong>消费端还会重复吗？</strong>会。事务消息只保证「本地事务和消息发送」的一致性，投递语义仍是 at-least-once，消费端照样要幂等。</li><li><strong>和 Kafka 的事务有什么区别？</strong>Kafka 的事务主要服务「读-处理-写回 Kafka」的 exactly-once（EOS），写外部系统还得自己保证；RocketMQ 的事务消息面向「本地数据库事务 + 发消息」这个业务场景。</li></ul>' },
      { h: '易错点', html: '<ul><li>说事务消息保证「消息只被消费一次」。它只管发送侧一致性，消费侧仍是至少一次。</li><li>说回滚能撤销已经执行的下游操作。回滚只是不投递，已经消费掉的下游要自己补偿。</li><li>把「回查 15 次」当官方参数背，5.x 官方给的是 4 小时超时。</li><li>本地事务状态只存在内存里，回查时查不到——这是实际项目里最容易翻车的地方。</li><li>以为事务消息能替代对账。最终一致的系统里，对账永远是最后一道防线。</li></ul>' }
    ],
    sourceHints: [
      { title: 'RocketMQ 中文社区 - RocketMQ 的事务消息是如何实现的？', url: 'https://rocketmq-learning.com/faq/ons-user-question-history17504', note: '半消息、Op 消息、回查补偿的问答，确认这是 RocketMQ 面试的固定追问' },
      { title: '消息队列中间件面试题 —— 从 Kafka 架构到消息可靠性的深度问答', url: 'https://xirain.github.io/techlearn/posts/message-queue-interview', note: '把「半消息 + 本地事务 + 回查」和 2PC 的对比列为标准答法' }
    ],
    refs: [
      { title: 'Apache RocketMQ - 事务消息', url: 'https://rocketmq.apache.org/zh/docs/featureBehavior/04transactionmessage', supports: '半消息存事务存储系统且对消费者不可见；Commit 后重新写入普通存储；二次确认丢失或 Unknown 时服务端发起回查' },
      { title: 'Apache RocketMQ - 参数约束和建议', url: 'https://rocketmq.apache.org/zh/docs/introduction/03limits', supports: '事务异常检查间隔默认 60 秒；第一次回查时间最大不超过 1 小时；半事务消息最大超时 4 小时且不支持自定义修改，超时强制回滚；消费重试默认 16 次' }
    ]
  },
  {
    id: 'mq-selection',
    title: 'Kafka、RocketMQ、RabbitMQ 怎么选型？',
    category: '消息队列',
    date: '2026-12-02',
    time: '12:50',
    read: 6,
    hot: true,
    tags: ['Kafka', 'RocketMQ', 'RabbitMQ', '选型'],
    summary: '按消息形态选，不按谁最快选：日志/埋点/流处理选 Kafka，交易类业务消息选 RocketMQ，复杂路由 + 多语言 + 中小规模选 RabbitMQ。',
    sections: [
      { h: '30 秒速答', html: '<p>三句话定位：</p><ul><li><strong>Kafka</strong>：面向「日志/事件流」的分布式日志系统。顺序追加 + 分区，吞吐最高、可长期保留和重放，适合日志采集、埋点管道、流计算源头。</li><li><strong>RocketMQ</strong>：面向「业务消息」的中间件。事务消息、定时/延时消息、顺序消息、消费重试、死信队列都是原生能力，适合订单、支付这类交易链路。</li><li><strong>RabbitMQ</strong>：面向「灵活路由」的 AMQP 消息代理。Exchange 四种类型路由能力强、延迟低，适合任务分发、RPC 异步化、多语言协作的中小规模场景。</li></ul><p>答题时一定要补一句：<strong>选型不是选性能冠军，是选「主要需求能被原生能力覆盖、短板落在团队能治理的范围内」</strong>。</p>' },
      { h: '展开：按维度拆开对比', html: '<p><strong>业务特性覆盖</strong>（这块最能拉开差距）：RocketMQ 官方文档的能力对比表里，Kafka 的 Transactional Message 标为 Not supported、Delayed Message 标为 Not supported、Dead Letter Queue 标为 Manual implementation、Ordering 标为 Partition-level only。要注意这张表是厂商口径：Kafka 从 0.11 起是有事务的（EOS），只是它面向「读-处理-写回 Kafka」，不是「本地数据库事务 + 发消息」那种业务事务消息。</p><p><strong>路由能力</strong>：RabbitMQ 官方把 Exchange 分四种——direct 按 routing key 精确匹配；fanout 广播给所有绑定的队列，忽略 routing key；topic 按模式匹配，<code>*</code> 匹配一个段、<code>#</code> 匹配零到多段；headers 按消息头匹配。这套模型能拼出很细的分发规则，Kafka 和 RocketMQ 都做不到这么灵活。</p><p><strong>消费模型</strong>：Kafka 是消费组 + 分区，组内一个分区只给一个消费者；RocketMQ 是消费组 + 队列，支持集群消费和广播消费；RabbitMQ 是队列 + 消费者，push 为主，靠 prefetch 控流。</p><p><strong>堆积能力</strong>：这是工程上很实际的一条。Kafka 的消息本质是顺序日志，堆积就是多占磁盘；RabbitMQ 的队列要维护大量消息状态，堆积后内存和性能压力明显更大，所以它更适合当「低延迟通道」而不是「大缓冲池」。</p>' },
      { h: '场景与取舍', html: '<ul><li><strong>日志、埋点、CDC、流处理</strong>：Kafka。需要长期保留、按时间回放、接 Flink/Spark 生态。</li><li><strong>订单、支付、库存</strong>：RocketMQ。需要事务消息保证「本地事务 + 发消息」一致，需要延迟消息做超时关闭，需要顺序消息保证状态流转。</li><li><strong>任务分发、RPC 异步化、IoT 多协议</strong>：RabbitMQ。路由复杂、客户端语言多、单条消息不能丢但量不大。</li></ul><p>现实里常见混合架构：Kafka 做数据总线，RocketMQ 做交易链路，RabbitMQ 做内部任务调度。但要控制数量——每多一套中间件，就多一套监控、告警、扩容、容灾和值班手册。团队已有成熟集群时，「复用现有」往往比「选更优的」更划算。</p>' },
      { h: '高频追问', html: '<ul><li><strong>Kafka 能做业务消息吗？</strong>能，但延迟消息、业务事务消息、死信重试都要自己补，补出来的东西未必比直接用 RocketMQ 稳定。</li><li><strong>RocketMQ 和 Kafka 吞吐差多少？</strong>别给具体数字，压测环境和版本一变就过时。说设计差异更稳：Kafka 更极致地做顺序日志和批量，RocketMQ 在存储上多了 ConsumeQueue 索引，兼顾随机读和业务特性。</li><li><strong>为什么不用 Pulsar？</strong>存算分离、多租户是优势，但组件更多（Broker + BookKeeper）、运维复杂度最高，中小团队容易撑不住。</li><li><strong>能不能只用一个？</strong>可以，很多公司只用 Kafka 或只用 RocketMQ。选型的第一约束通常是「团队会不会运维」，而不是功能表。</li></ul>' },
      { h: '易错点', html: '<ul><li>用「Kafka 最快」当唯一理由，完全不看业务要不要事务、延迟、顺序。</li><li>拿 RocketMQ 官方对比表里「Kafka 不支持事务」直接下结论，忽略 Kafka 有 EOS 事务但语义不同。</li><li>忽略团队运维能力。理论上更合适的产品，运维不匹配时实际表现更差。</li><li>同时引入三套 MQ 还不做统一监控，故障时排查成本翻倍。</li><li>只看吞吐数字，不看堆积能力和延迟特性。</li></ul>' }
    ],
    sourceHints: [
      { title: '主流消息队列选型：Kafka、RocketMQ、RabbitMQ 的定位差异', url: 'https://bbs.huaweicloud.com/blogs/532264', note: '按业务负载给出选型路径，并强调运维成本与「按场景选而非按热度站队」' },
      { title: '【消息队列】选型深度对比：Kafka vs RocketMQ vs RabbitMQ', url: 'https://tencentcloud.csdn.net/69eac87c0a2f6a37c5a5467e.html', note: '把选型决策树（吞吐优先/可靠性优先/功能灵活优先）列为高频答法' }
    ],
    refs: [
      { title: 'Apache RocketMQ - Why Choose RocketMQ（Feature Comparison）', url: 'https://rocketmq.apache.org/docs/', supports: '官方能力对比表：Kafka 的事务消息/延迟消息/死信/顺序能力的标注口径（厂商视角）' },
      { title: 'RabbitMQ - Exchanges', url: 'https://www.rabbitmq.com/docs/exchanges', supports: 'direct 精确匹配、fanout 广播忽略 routing key、topic 的 * 与 # 通配语义、headers 按消息头匹配' }
    ]
  },
  {
    id: 'mq-dlx-and-delay',
    title: '死信队列和延迟消息怎么做？',
    category: '消息队列',
    date: '2026-12-02',
    time: '12:45',
    read: 6,
    hot: false,
    tags: ['RabbitMQ', '死信队列', '延迟消息', 'DLX'],
    summary: '死信是消费不了的消息的兜底出口，RabbitMQ 用 DLX 接，触发条件官方列了四条。延迟消息三家不同：RocketMQ 原生、RabbitMQ 用 TTL+DLX 或 quorum delayed retry、Kafka 没有原生支持。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>死信队列</strong>：消息没法正常消费时的兜底出口。RabbitMQ 用死信交换机（DLX）实现，官方列了四个触发条件——被 reject/nack 且 requeue=false、消息 TTL 过期、队列超过长度上限被丢弃、quorum 队列的投递次数超过 delivery-limit。</p><p><strong>延迟消息</strong>：让消息在指定时间后才可被消费。三家实现不同：</p><ul><li>RocketMQ：原生定时消息，指定一个毫秒时间戳。</li><li>RabbitMQ：经典做法是 TTL + DLX 拼出来，官方现在推荐 quorum 队列的 delayed retry。</li><li>Kafka：没有原生延迟消息，要自己起定时任务或转存到延迟 Topic。</li></ul>' },
      { h: '展开：两个机制的细节', html: '<p><strong>RabbitMQ 死信</strong>：DLX 本身就是一个普通 Exchange，可以配任意类型。配置方式是给队列设 <code>dead-letter-exchange</code> 和 <code>dead-letter-routing-key</code>——官方建议用 policy 而不是队列声明时的 <code>x-arguments</code>，因为 x-arguments 写死后改不了，得重建队列。</p><p>几个容易漏的官方细节：<strong>整个队列过期时，里面的消息不会被死信</strong>；死信本质是重新发布，默认不带 publisher confirm，所以集群环境下不保证安全，目标队列不可用时消息会丢；quorum 队列支持 at-least-once 的死信。还有，死信可以和 TTL 组成环来做延迟重试，但官方明确说 quorum 队列的 delayed retry 更推荐——不重写消息、不会丢、支持线性退避。</p><p><strong>延迟消息</strong>：RocketMQ 5.x 官方文档说定时时间是一个毫秒级 Unix 时间戳（不是时长），必须设在当前时间之后，超出定时时长范围则不生效、立即投递；定时时长最大值默认 24 小时且不支持自定义修改；精度默认 1000ms，即秒级。消息在到期前存在定时存储系统里，到点才写回普通存储。</p><p>RabbitMQ 用 TTL + DLX 做延迟有一个天然缺陷：过期消息虽然不会再被投递给消费者，但官方明确说「只有当过期消息到达队头时才会被真正丢弃」，死信也是在队头触发。所以如果一条 TTL 30 分钟的消息排在队头，后面 TTL 5 分钟的消息就得等它先出队，延迟精度直接失真。</p>' },
      { h: '场景与取舍', html: '<ul><li><strong>订单 30 分钟未支付自动关闭</strong>：RocketMQ 用定时消息最直接；RabbitMQ 用延迟插件或 quorum 的 delayed retry；不建议用单队列 TTL+DLX 硬拼，队头阻塞会让「30 分钟」变成「至少 30 分钟，可能更久」。</li><li><strong>消费失败的兜底</strong>：进死信队列 + 告警 + 人工或定时补偿。注意死信队列只是「另一个队列」，没人消费它就一直堆着，不会自动重试。</li><li><strong>延迟重试</strong>：RabbitMQ quorum 队列原生支持，Kafka 通常靠「重试 Topic + 定时搬运」自己实现。</li></ul><p>取舍点：延迟消息的精度和规模是矛盾的。大量消息定在同一时刻会集中触发，官方也提示要避免「大量相同定时时刻的消息」。所以业务上要给延迟时间加随机抖动。</p>' },
      { h: '高频追问', html: '<ul><li><strong>死信队列会自动重试吗？</strong>不会。它只是一个接收队列，需要有人消费、或者配定时任务捞出来重投。</li><li><strong>死信会丢吗？</strong>会。官方说死信是重新发布，默认不开 publisher confirm，目标队列不可用时消息丢失。要可靠就用 quorum 队列。</li><li><strong>Kafka 怎么做延迟消息？</strong>常见做法是按延迟级别分多个 Topic，消费者拉取后判断是否到时间，没到就暂停分区或转存；也有用时间轮在应用层实现的。</li><li><strong>TTL+DLX 做延迟队列有什么坑？</strong>队头阻塞（短 TTL 排在长 TTL 后面）、消息堆积后过期判断不及时、每个延迟级别都要一套队列。</li></ul>' },
      { h: '易错点', html: '<ul><li>说死信队列会自动重试或自动补偿——它只是个普通队列。</li><li>用 TTL+DLX 做延迟队列，不考虑队头阻塞，压测时才发现延迟不准。</li><li>以为整个队列过期会把消息送进死信。官方明确不会。</li><li>用 <code>x-arguments</code> 硬编码死信配置，后续改配置必须删队列重建。</li><li>说 Kafka 原生支持延迟消息。</li></ul>' }
    ],
    sourceHints: [
      { title: '消息队列中间件面试题 —— 从 Kafka 架构到消息可靠性的深度问答', url: 'https://xirain.github.io/techlearn/posts/message-queue-interview', note: '把死信触发条件、DLX 流程、TTL+DLX 做延迟队列列为 RabbitMQ 固定考点' },
      { title: '【2026版】消息队列面试高频题：从基础到 Kafka、RocketMQ、RabbitMQ', url: 'http://mp.weixin.qq.com/s?__biz=MzcwMDMxODU5MQ==&mid=2247483679&idx=1&sn=05a4263a6c312c2da7823ad30d6c09e4', note: 'RabbitMQ 篇把 Exchange、死信、延迟作为收尾三问' }
    ],
    refs: [
      { title: 'RabbitMQ - Dead Letter Exchanges', url: 'https://www.rabbitmq.com/docs/dlx', supports: '死信的四个触发条件；整个队列过期不会死信；policy 优于 x-arguments；死信是重新发布、默认无 publisher confirm、可能丢失；quorum 队列支持至少一次死信与 delayed retry' },
      { title: 'RabbitMQ - Time-To-Live and Expiration', url: 'https://www.rabbitmq.com/docs/ttl', supports: '过期消息只有到达队头才会被真正丢弃，解释了 TTL+DLX 做延迟队列的队头阻塞问题' },
      { title: 'Apache RocketMQ - 定时/延时消息', url: 'https://rocketmq.apache.org/zh/docs/featureBehavior/02delaymessage', supports: '定时时间用毫秒时间戳、必须晚于当前时间、最大 24 小时且不支持修改、精度 1000ms、超范围立即投递；避免大量同一时刻的定时消息' }
    ]
  },
  {
    id: 'mysql-btree-why',
    title: '为什么 MySQL 索引用 B+ 树，不用 B 树、红黑树或哈希？',
    category: '数据库',
    date: '2026-12-02',
    time: '13:55',
    read: 7,
    hot: true,
    tags: ['MySQL', 'B+树', '索引结构', '磁盘IO'],
    summary: '索引结构比的不是算法复杂度，是「找到一行要读几个磁盘页」。B+ 树非叶子只存键和页号、叶子按序连成链表，于是扇出大、树矮、范围查询还快。',
    sections: [
      { h: '30 秒速答', html: '<p>先给结论：<strong>索引结构的选择由磁盘 IO 决定，比的是「找到一行要读几个页」，不是比较算法复杂度。</strong></p><ul><li><strong>B+ 树</strong>：非叶子节点只存键和页号，不存数据行，所以同样一页能放更多路，扇出大、树矮；所有数据在叶子，叶子之间按顺序连成链表，范围查询顺着链表扫就行。</li><li><strong>B 树</strong>：非叶子节点也存数据行，一页能放的键少很多，扇出小、树更高，多一层就多一次随机 IO。</li><li><strong>红黑树</strong>：二叉结构，千万级数据树高二十多层，等于二十多次随机 IO。</li><li><strong>哈希</strong>：等值查询 O(1)，但范围查询、排序、最左前缀匹配全都用不上。</li></ul><p>一句话总结：B+ 树是「为磁盘页定制的多路平衡树」，把非叶子节点的空间全用来提高扇出，把数据压到叶子并串成链表。</p>' },
      { h: '展开：三个对比逐个拆', html: '<p><strong>先看磁盘的读写单位。</strong>InnoDB 的页大小默认 16KB（官方原话：<em>By default, all tablespaces have a page size of 16KB</em>）。读一行实际是把这一行所在的整个页读进内存，所以优化的目标是「让一次页读取尽可能多地排除掉不可能命中的行」。</p><p><strong>B+ 树为什么扇出大。</strong>非叶子节点每个槽位只存「键 + 子页号」。假设主键是 bigint 占 8 字节、页号约 6 字节，一页 16KB 大约能放 1100 个槽位；叶子页假设一行 1KB，能放 16 行。那么三层高度大约是 1100 × 1100 × 16 ≈ 1900 万行，也就是最多读三次页。这个数字是估算，行宽和主键一改就变，但量级说明了问题：<strong>扇出大一层，容量就差三个数量级。</strong></p><p><strong>B 树为什么不行。</strong>B 树的非叶子节点里也挂数据行。如果一行 1KB，一页就只能放十几个键值对，扇出从一千多掉到十几，三层只能存几千到几万行。想存同样多的数据就得加高树，每一层都是一次随机 IO。</p><p><strong>红黑树为什么不行。</strong>红黑树是二叉的，树高约 log₂N。一千万行对应 24 层左右，每次从根走到叶子是 24 次节点访问——在内存里还好，在磁盘上就是 24 次随机 IO。B+ 树把这个数字压到 3 次。</p><p><strong>哈希为什么不行。</strong>哈希表只能回答「这个键对应哪一行」，回答不了「大于 100 的所有行」「按创建时间排序的前 20 行」。MySQL 只在 MEMORY 引擎上支持显式哈希索引；InnoDB 内部有自适应哈希索引，那是引擎自己根据访问模式建的，不能手动创建。</p><p>还有一个官方细节值得提：InnoDB 给每个索引分配两个 segment，<strong>一个给非叶子节点、一个给叶子节点</strong>。官方的说法是，<strong>保持叶子节点在磁盘上连续能获得更好的顺序 IO</strong>，因为叶子节点里才是真正的表数据。这是 B+ 树结构在存储层的直接体现。</p>' },
      { h: '场景与取舍', html: '<p><strong>叶子连成链表换来了什么。</strong>查 <code>WHERE id BETWEEN 100 AND 200</code> 时，B+ 树先用三次 IO 定位到 id=100 所在的叶子页，然后<strong>顺着叶子页的双向链表往后扫</strong>，不需要每次回根节点重新定位。这是 B 树做不到的：B 树的数据分散在所有层，范围扫描要在层之间来回跳。</p><p><strong>代价是什么。</strong>同一个键在非叶子和叶子里各存一份，空间上多了一份冗余；写入时除了叶子页，路径上的非叶子页也可能要改。用空间和写放大换读取效率，这个交易在「读多写少、数据量远超内存」的 OLTP 场景里是划算的。</p><p><strong>为什么主键建议自增。</strong>这是 B+ 树结构直接推出来的结论：自增主键永远插在最后一页的末尾，页写满了就申请新页；随机主键（比如 UUID）要插到中间某个位置，目标页满了就触发<strong>页分裂</strong>——把一页拆成两页、搬走一半数据，还要更新父节点的指针。所以自增主键的写入更顺序、页利用率更高。</p><p><strong>对比 LSM 树。</strong>LevelDB、RocksDB、HBase 用的是 LSM 树：写入先追加到内存表和日志，再批量刷成有序文件，写性能好得多；代价是读的时候可能要查多层文件，还要靠 compaction 合并。选 B+ 树还是 LSM，本质是选「读优化」还是「写优化」。</p>' },
      { h: '高频追问', html: '<ul><li><strong>B 树和 B+ 树的区别，一句话说完？</strong>B 树的非叶子节点存数据，B+ 树只存键、数据全在叶子，且叶子之间有链表。</li><li><strong>三层能存多少行？</strong>别背死数字，给公式：<code>扇出^层数 × 每叶行数</code>。扇出取决于键长，每叶行数取决于行宽。面试官问这个是想看你知不知道它随行宽变化。</li><li><strong>为什么不用跳表？</strong>跳表是内存友好的结构（Redis 的 zset 在用），靠多层索引指针加速；放到磁盘上，每一层都是一次独立页访问，且层数不好控制。B+ 树把「多层」压进了页内的数组，一次 IO 走一层。</li><li><strong>InnoDB 里只有 B+ 树索引吗？</strong>不是。全文索引用倒排索引，空间索引用 R 树，MEMORY 引擎支持哈希索引。</li><li><strong>为什么索引字段不能太长？</strong>键越长，一页放的槽位越少，扇出越小，树越高；二级索引里还要复制主键，长索引会让整棵树膨胀。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>把「B+ 树」当成官方说法。</strong>MySQL 官方手册的措辞是 B-tree（<em>Most MySQL indexes are stored in B-trees</em>），全篇没有「B+ 树」这个词。B+ 树是源码实现和社区的叫法。面试时说「官方文档写作 B-tree，实际实现是 B+ 树」比直接背名词更稳。</li><li><strong>把「三层两千万行」当结论背。</strong>这是按特定行宽和主键长度算出来的估算，换个表就不成立。</li><li><strong>说 B+ 树查询是 O(1)。</strong>是 O(log N)，只不过底数（扇出）非常大，所以层数极少。</li><li><strong>说哈希索引比 B+ 树快所以应该都用哈希。</strong>哈希只解决等值，范围、排序、前缀匹配全废，InnoDB 也不让你手动建。</li><li><strong>忽略页分裂这个代价。</strong>回答「为什么用自增主键」时如果只说「有序」，没说到页分裂，就是没答到点上。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MySQL 终极指南：三万字精华 100 问面试宝典', url: 'https://cloud.baidu.com/article/5379880', note: '把「为什么用 B+ 树而不用红黑树」列为索引篇第一问，追问方向是非叶子节点存什么、叶子指针的作用' },
      { title: 'MySQL 常见面试题汇总', url: 'https://devpress.csdn.net/v1/article/detail/158837483', note: 'B+Tree vs B-Tree 的对比表被反复转载，说明这是固定考点' }
    ],
    refs: [
      { title: 'MySQL 8.4 Reference Manual - How MySQL Uses Indexes', url: 'https://dev.mysql.com/doc/refman/8.4/en/mysql-indexes.html', supports: '官方措辞是 B-trees；空间索引用 R 树、MEMORY 支持哈希索引；最左前缀；覆盖索引；选择性越高的索引优先' },
      { title: 'MySQL 8.4 Reference Manual - File Space Management', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-file-space.html', supports: '默认页大小 16KB；每个索引分配两个 segment，非叶子一个叶子一个，叶子连续存放以获得更好的顺序 IO' },
      { title: 'MySQL 8.4 Reference Manual - Clustered and Secondary Indexes', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html', supports: '聚簇索引存行数据；二级索引每条记录含主键列，用主键回聚簇索引找行；主键长会让二级索引占用更多空间' }
    ]
  },
  {
    id: 'mysql-clustered-covering-index',
    title: '聚簇索引和二级索引有什么区别？回表和覆盖索引是什么？',
    category: '数据库',
    date: '2026-12-02',
    time: '13:53',
    read: 6,
    hot: true,
    tags: ['MySQL', '聚簇索引', '回表', '覆盖索引'],
    summary: '聚簇索引的叶子存整行，二级索引的叶子只存「索引列 + 主键」。所以走二级索引拿不到想要的列时，要拿主键再查一次聚簇索引，这就是回表。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>聚簇索引</strong>：索引和数据存在一起，叶子节点直接是整行数据。InnoDB 里聚簇索引就是主键索引；没有主键就找第一个全列 NOT NULL 的唯一索引；都没有就建一个隐藏的 6 字节 row ID。</p><p><strong>二级索引</strong>：叶子节点存的是「索引列的值 + 主键值」，不是整行。</p><p><strong>回表</strong>：用二级索引找到主键，再拿主键去聚簇索引查一次完整行。查两次树。</p><p><strong>覆盖索引</strong>：查询要的所有列都在这棵二级索引里（包括主键，因为二级索引本来就带主键），就不用回表，<code>EXPLAIN</code> 的 <code>Extra</code> 会显示 <code>Using index</code>。</p>' },
      { h: '展开：两个索引的叶子长什么样', html: '<p>官方对二级索引的描述很直接：<em>each record in a secondary index contains the primary key columns for the row, as well as the columns specified for the secondary index</em>。这句话决定了后面所有推论。</p><p>举个例子，表 <code>orders(id, user_id, status, amount, created_at)</code>，主键 <code>id</code>，二级索引 <code>idx_user(user_id)</code>：</p><pre><code>聚簇索引叶子：  [id=1] → 整行 (1, 100, &#39;paid&#39;, 99.00, ...)\n二级索引叶子：  [user_id=100] → 主键 1</code></pre><p>执行 <code>SELECT amount FROM orders WHERE user_id = 100</code>：先在 <code>idx_user</code> 上找到 <code>user_id=100</code> 对应的主键 1，再拿 1 去聚簇索引取整行，拿出 <code>amount</code>。两次 B+ 树查找，第二次是随机 IO——这就是回表的成本。</p><p>如果改成 <code>SELECT id, user_id FROM orders WHERE user_id = 100</code>，要的两列都在 <code>idx_user</code> 里（<code>id</code> 是隐含带的主键），一次查找就够，不用回表。</p><p>官方还提了一句常被忽略的话：<strong>主键长会让二级索引占更多空间</strong>（<em>If the primary key is long, the secondary indexes use more space</em>）。因为每个二级索引的每条记录都复制了一份主键，用 UUID 当主键等于给每个索引都加了一截。</p><p><strong>为什么要用聚簇索引。</strong>官方说得很清楚：通过聚簇索引访问行很快，因为索引搜索直接找到包含行数据的页；表大的时候，相比「索引和行数据分开存」的组织方式往往能省一次磁盘 IO。代价是插入不再那么随便——数据必须按主键有序放。</p>' },
      { h: '场景与取舍', html: '<ul><li><strong>分页列表只查 id</strong>：<code>SELECT id FROM orders WHERE user_id = 100 ORDER BY created_at DESC LIMIT 20</code>，如果建了 <code>(user_id, created_at)</code>，这个查询完全在索引里完成，再按 id 批量取详情——这就是「延迟关联」的思路。</li><li><strong>把高频查询做成覆盖索引</strong>：给 <code>(user_id, status)</code> 建索引后，<code>SELECT status FROM ... WHERE user_id = ?</code> 不用回表。代价是索引变宽、写入要维护更多列。</li><li><strong>别为了覆盖索引建超宽索引</strong>：把 <code>amount</code>、<code>remark</code>、<code>address</code> 全塞进索引，索引体积可能比表还大，写入放大严重。覆盖索引适合「列少、查询极高频」的场景。</li></ul><p>取舍的核心是：<strong>回表是随机 IO，比顺序扫索引贵得多</strong>。所以优化时优先减少「回表次数」（减少扫描行数），而不是先想着减少「回表列数」。</p>' },
      { h: '高频追问', html: '<ul><li><strong>没有主键会怎样？</strong>InnoDB 先找第一个所有列都 NOT NULL 的唯一索引当聚簇索引；都没有就生成隐藏列 <code>GEN_CLUST_INDEX</code>，6 字节、单调递增的 row ID。这意味着所有二级索引都会复制这 6 字节，而且你没法用它做查询条件。</li><li><strong>为什么 <code>SELECT *</code> 用不上覆盖索引？</strong>因为它要所有列，二级索引里不可能有所有列，必然回表。官方在 <code>EXPLAIN</code> 页里说 <code>Using index</code> 的条件是「只用到单个索引里的列」。</li><li><strong>覆盖索引一定比回表快吗？</strong>不一定。如果命中行数很多，扫索引的代价也会上去；但通常仍优于大量随机回表，因为顺序 IO 便宜。</li><li><strong>二级索引的叶子为什么带主键而不是行地址？</strong>因为聚簇索引的叶子会随页分裂移动，行地址不稳定；存主键则只要主键不变，指针就一直有效。</li><li><strong><code>Using index</code> 和 <code>Using index condition</code> 有什么区别？</strong>前者是覆盖索引、完全不回表；后者是索引下推，在引擎层先用索引列过滤，减少回表次数，但还是要回表。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>说二级索引叶子存的是行地址或指针。</strong>InnoDB 存的是主键值，MyISAM 才存行地址。</li><li><strong>把「覆盖索引」说成一种索引类型。</strong>它是查询恰好能用上索引全部所需列的一种状态，不是 <code>CREATE INDEX</code> 的语法。</li><li><strong>认为主键用什么类型都行。</strong>主键长度会乘到每个二级索引上，UUID、长字符串做主键会显著膨胀存储。</li><li><strong>把 <code>Using index</code> 和 <code>Using index condition</code> 混为一谈。</strong>前者不回表，后者仍回表，只是少回几次。</li><li><strong>说「聚簇索引就是主键索引」而不说例外。</strong>没有主键时 InnoDB 会退到唯一索引或隐藏索引，这个细节面试官很爱问。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MySQL 常见面试题汇总', url: 'https://devpress.csdn.net/v1/article/detail/158837483', note: '聚簇索引 vs 非聚簇索引、回表查询、覆盖索引被列为索引篇固定三连' },
      { title: 'MySQL 面试通关指南：30 个高频问题深度解析', url: 'https://cloud.baidu.com/article/5702601', note: '把「尽量使用覆盖索引」「索引维护成本」列为优化原则，说明考察落点在成本权衡' }
    ],
    refs: [
      { title: 'MySQL 8.4 Reference Manual - Clustered and Secondary Indexes', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html', supports: '聚簇索引存行数据、默认等同主键；无主键时退到唯一索引或隐藏 GEN_CLUST_INDEX（6 字节 row ID）；二级索引每条记录含主键；主键长会增大二级索引空间' },
      { title: 'MySQL 8.4 Reference Manual - EXPLAIN Output Format', url: 'https://dev.mysql.com/doc/refman/8.4/en/explain-output.html', supports: 'Using index 表示只从索引树取数据、无需额外 seek 读实际行；Using index condition 表示索引条件下推、延迟读整行' }
    ]
  },
  {
    id: 'mysql-leftmost-prefix-icp',
    title: '联合索引的最左前缀原则，跳列为什么就用不上？索引下推又是什么？',
    category: '数据库',
    date: '2026-12-02',
    time: '13:51',
    read: 7,
    hot: true,
    tags: ['MySQL', '联合索引', '最左前缀', '索引下推'],
    summary: '联合索引等价于把所有列拼起来排序后的一个数组，所以只有从第一列开始连续的前缀才有顺序可用。跳列之后无法二分定位，只能退化成扫描加过滤。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>最左前缀</strong>：联合索引 <code>(a, b, c)</code> 等价于把 a、b、c 三列的值拼起来整体排序的一个数组。只有从 a 开始的连续前缀——<code>(a)</code>、<code>(a,b)</code>、<code>(a,b,c)</code>——在索引里是有序的，能二分定位。跳过 a 直接查 b 或 c，相当于在一个乱序的数组里找值，索引用不上。</p><p><strong>两个关键限制</strong>：</p><ul><li>跳列：<code>WHERE a=1 AND c=3</code> 只能用上 a 这一列，c 只能在取出后过滤。</li><li>范围之后断掉：<code>WHERE a=1 AND b>2 AND c=3</code>，b 用了范围后，c 无法再用于定位。</li></ul><p><strong>索引下推（ICP）</strong>：本来引擎按索引找到行就得回表把整行读出来，交给 Server 层判断 <code>WHERE</code>。ICP 把这个判断里「只用索引列就能算」的部分下推到引擎层，不满足就直接跳过、不回表。省的是回表次数。</p>' },
      { h: '展开：为什么必须从最左开始', html: '<p>官方的定义很干脆：<em>A multiple-column index can be considered a sorted array, the rows of which contain values that are created by concatenating the values of the indexed columns.</em>——把多列索引看成一个排序数组，数组元素是各列值拼接出来的。</p><p>所以 <code>(last_name, first_name)</code> 相当于按「姓 + 名」拼起来的字符串排序。你能快速找到「姓张的所有人」，也能找到「姓张且名三的人」，因为它们在拼接串里是连续的一段。<strong>但你没法快速找到「名字叫三的所有人」</strong>，因为名三可能跟任何一个姓组合，散落在整个数组里。</p><p>官方给的例子正好说明这一点：<code>(last_name, first_name)</code> 索引能用于</p><pre><code>WHERE last_name=&#39;Jones&#39;\nWHERE last_name=&#39;Jones&#39; AND first_name=&#39;John&#39;\nWHERE last_name=&#39;Jones&#39; AND first_name&gt;=&#39;M&#39; AND first_name&lt;&#39;N&#39;</code></pre><p>但<strong>不能</strong>用于 <code>WHERE first_name=&#39;John&#39;</code>，也不能用于 <code>WHERE last_name=&#39;Jones&#39; OR first_name=&#39;John&#39;</code>。官方原文：<em>MySQL cannot use the index to perform lookups if the columns do not form a leftmost prefix of the index.</em></p><p><strong>范围之后为什么断掉。</strong>还是那个排序数组。<code>a=1 AND b&gt;2</code> 定位到的是一段连续区间（a 固定、b 在一段范围里）。在这段区间内，c 的值是乱的——因为排序键是 a、b、c，b 不同就轮不到 c 起作用。所以 c 只能扫出来再过滤。</p><p><strong>ICP 具体省了什么。</strong>官方描述：没有 ICP 时，引擎遍历索引定位到行，把整行读出来返回给 Server 层，Server 层再判断 <code>WHERE</code>；有 ICP 时，Server 把「只用索引列就能算」的那部分条件下推给引擎，引擎拿着索引条目先算一遍，不满足就直接跳到下一个索引条目，<strong>根本不读整行</strong>。</p><p>官方举的例子：索引 <code>(zipcode, lastname, firstname)</code>，查询 <code>WHERE zipcode=&#39;95054&#39; AND lastname LIKE &#39;%etrunia%&#39; AND address LIKE &#39;%Main Street%&#39;</code>。zipcode 能定位，lastname 的左模糊不能用于定位但能在索引条目上判断，于是先滤掉不匹配的 lastname，只对剩下的回表。这一步可能省掉大量回表。</p>' },
      { h: '场景与取舍', html: '<p><strong>联合索引的列顺序怎么定。</strong>几个经验规则，按优先级：</p><ol><li><strong>等值查询的列放前面，范围查询的列放后面</strong>，否则范围会把后面的列全废掉。</li><li><strong>选择性高的放前面</strong>——官方说多个索引可选时优先用「能找到最少行数」的那个，同一索引内的列顺序同理。</li><li><strong>排序和分组要能复用索引顺序</strong>：<code>WHERE user_id=? ORDER BY created_at DESC</code>，建 <code>(user_id, created_at)</code> 就能既过滤又免排序；反过来建 <code>(created_at, user_id)</code> 就用不上过滤。</li></ol><p><strong>ICP 的开关和限制</strong>：默认开启，可用 <code>optimizer_switch</code> 的 <code>index_condition_pushdown</code> 关闭。官方明确它只用于 <code>range</code>、<code>ref</code>、<code>eq_ref</code>、<code>ref_or_null</code> 这几种访问方式，且 InnoDB 只对二级索引生效——聚簇索引本来整行就在 buffer 里，下推省不了 IO。</p><p><strong>什么时候别硬凑联合索引。</strong>如果几列的查询组合非常分散（今天查 a，明天查 b，后天查 a+c），不如建两个单列索引让优化器走 index merge，或者接受其中一个查询慢一点。联合索引的维护成本是实打实的写入开销。</p>' },
      { h: '高频追问', html: '<ul><li><strong><code>(a,b,c)</code> 上 <code>WHERE b=2 AND a=1</code> 能用吗？</strong>能。SQL 里条件的书写顺序不影响，优化器会自己匹配最左前缀。</li><li><strong><code>(a,b,c)</code> 上 <code>WHERE a=1 AND c=3</code> 用到几列？</strong>只有 a 用于定位，c 只能过滤。但如果有 ICP 且 c 在索引里，c 会在引擎层过滤，减少回表。</li><li><strong><code>WHERE a&gt;1 AND b=2</code> 呢？</strong>a 走范围扫描，b 无法用于定位（但可用于 ICP 过滤）。所以设计时等值列要放范围列前面。</li><li><strong>ICP 和覆盖索引的区别？</strong>ICP 还是回表，只是少回几次；覆盖索引完全不回表。两者可以同时出现，但 <code>Extra</code> 里显示 <code>Using index condition</code> 时说明还在回表。</li><li><strong>为什么有 ICP 之后还是需要把范围列放最后？</strong>因为 ICP 只是减少回表，索引定位仍只有前缀那一小段有效；把等值列提前能把定位区间收得更窄。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>说「跳列就完全用不上索引」。</strong>不准确：前缀部分仍然有效，只是后面的列退化成过滤。</li><li><strong>把 <code>WHERE a=1 AND c=3</code> 说成用到了 a 和 c 两列。</strong><code>key_len</code> 会告诉你只用了一列的长度。</li><li><strong>以为 <code>OR</code> 能走联合索引。</strong>官方例子明确写了 <code>last_name=&#39;Jones&#39; OR first_name=&#39;John&#39;</code> 用不上这个索引。</li><li><strong>把 ICP 说成「不回表」。</strong>下推的是条件下推，不是数据返回；<code>Extra</code> 里出现的是 <code>Using index condition</code> 而不是 <code>Using index</code>。</li><li><strong>认为列顺序无所谓、「反正优化器会调整」。</strong>优化器能调整的是 SQL 里条件的顺序，不能改索引定义里列的顺序。</li></ul>' }
    ],
    sourceHints: [
      { title: '【MySQL 面试硬核复盘】行锁、事务、索引怎么答', url: 'https://cloud.tencent.com/developer/article/2640333', note: '把「(a,b,c) 上 WHERE a=1 AND c=3 索引生效了吗」称为几乎必问的经典题，并强调考察最左前缀匹配是否真理解' },
      { title: 'MySQL 常见面试题汇总', url: 'https://devpress.csdn.net/v1/article/detail/158837483', note: '最左前缀、避免在索引列上做计算、覆盖索引、索引下推并列为索引优化原则' }
    ],
    refs: [
      { title: 'MySQL 8.4 Reference Manual - Multiple-Column Indexes', url: 'https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html', supports: '多列索引可视为拼接后排序的数组；只有最左前缀可用于查找；官方给出 last_name/first_name 的能与不能的例子；最多 16 列' },
      { title: 'MySQL 8.4 Reference Manual - Index Condition Pushdown', url: 'https://dev.mysql.com/doc/refman/8.4/en/index-condition-pushdown-optimization.html', supports: 'ICP 把可用索引列判断的 WHERE 部分下推到引擎；只用于 range/ref/eq_ref/ref_or_null；InnoDB 仅对二级索引生效；EXPLAIN 显示 Using index condition' },
      { title: 'MySQL 8.4 Reference Manual - How MySQL Uses Indexes', url: 'https://dev.mysql.com/doc/refman/8.4/en/mysql-indexes.html', supports: '多列索引的任何最左前缀都可被优化器使用；排序分组在索引最左前缀上完成时可复用索引顺序' }
    ]
  },
  {
    id: 'mysql-isolation-phantom',
    title: '四种隔离级别分别解决什么问题？RR 真的解决幻读了吗？',
    category: '数据库',
    date: '2026-12-02',
    time: '13:49',
    read: 7,
    hot: true,
    tags: ['MySQL', '事务隔离', '幻读', 'MVCC'],
    summary: 'RR 的默认值不等于「幻读已被彻底消灭」：快照读靠 MVCC 看不到新行，当前读靠 next-key lock 挡住插入。但只要语句混合了当前读和快照读，幻读仍会出现。',
    sections: [
      { h: '30 秒速答', html: '<p>三个现象先对齐定义：<strong>脏读</strong>是读到别人未提交的数据；<strong>不可重复读</strong>是同一事务内两次读同一行，值变了；<strong>幻读</strong>是同一事务内两次按同一条件查，<strong>结果集的行数变了</strong>（多了或少了几行）。</p><p>四种级别：</p><ul><li><strong>READ UNCOMMITTED</strong>：什么都不挡，会脏读。</li><li><strong>READ COMMITTED</strong>：每条语句看到最新已提交快照，挡住脏读，但同一事务内两次读可能不同。</li><li><strong>REPEATABLE READ</strong>（InnoDB 默认）：整个事务用第一次读建立的快照，普通 SELECT 看得一致。</li><li><strong>SERIALIZABLE</strong>：<code>autocommit</code> 关闭时，普通 SELECT 被隐式转成 <code>SELECT ... FOR SHARE</code>。</li></ul><p><strong>RR 到底解决幻读没有？准确说法是：快照读不会看到幻读，当前读靠 next-key lock 阻止别人插入。但一个事务里混用两者，仍然可能看到幻读。</strong></p>' },
      { h: '展开：为什么说「RR 消除了幻读」不准确', html: '<p><strong>先说快照读为什么看不到幻读。</strong>官方定义：一致性读（普通的 <code>SELECT</code>）在 RR 下「所有一致性读都读同一个事务里第一次读建立的快照」（<em>all consistent reads within the same transaction read the snapshot established by the first such read</em>）。别人后来插入的行在你这个快照里根本不存在，所以你两次查到的行数一样。</p><p><strong>再说当前读为什么需要间隙锁。</strong><code>SELECT ... FOR UPDATE</code>、<code>UPDATE</code>、<code>DELETE</code> 不能读快照，必须读最新数据，也就必须挡住别人插入。官方讲幻读的页面举的例子就是 <code>SELECT * FROM child WHERE id &gt; 100 FOR UPDATE</code>：如果只锁了扫描到的索引记录、没锁住间隙，另一个会话就能插进 <code>id=101</code>，你第二次执行同样的查询就会多出一行。</p><p><strong>关键在这句官方注解：</strong>快照「只作用于 SELECT 语句，不一定作用于 DML」。官方原文后面还给了一个反直觉的例子：</p><pre><code>SELECT COUNT(c1) FROM t1 WHERE c1 = &#39;xyz&#39;;\n-- 返回 0，没有匹配行\nDELETE FROM t1 WHERE c1 = &#39;xyz&#39;;\n-- 删掉了几行，是别的会话刚刚提交的</code></pre><p>也就是说，<strong>你的快照里看不见的行，你的 DELETE 却删掉了</strong>。官方还补了一句：如果事务更新或删除了别的事务刚提交的行，这些变更对当前事务<strong>就变得可见了</strong>。这正是「RR 下仍然观察到幻读」的经典成因——先快照读说没有，再当前读发现有，再快照读又看见了。</p><p>官方还专门给了一条建议：<strong>不建议在同一个 RR 事务里混用加锁语句和非加锁 SELECT</strong>，因为两者看到的是两个不一致的表状态；这种情况你真正想要的是 SERIALIZABLE。</p>' },
      { h: '场景与取舍', html: '<p><strong>为什么很多公司把默认改成 RC。</strong>RC 下间隙锁基本关闭（官方：只用于外键约束检查和唯一性检查），锁的范围小、持锁时间短，并发和死锁情况都明显改善。代价是同一事务内可能读到不同结果，需要靠业务或显式加锁保证。</p><p>改 RC 有一个硬约束容易漏：<strong>官方明确 RC 只支持 row 格式的 binlog</strong>。如果配了 <code>binlog_format=MIXED</code>，用 RC 时服务器会自动切成 row 格式。这背后是主从一致性问题：statement 格式记录的是 SQL 原文，从库重放时数据已经变了，结果会不一致。</p><p><strong>什么时候必须用 RR 或更严。</strong>同一事务里要多次读同一批数据做判断（先查余额再扣减）、对账类任务、需要「读到的集合在整个事务里不变」的逻辑。<strong>什么时候 RC 够用。</strong>单条语句完成的事、报表类的宽松读、绝大多数高并发 OLTP 写入路径。</p><p><strong>SERIALIZABLE 的真实代价。</strong>它不是「加表锁」，而是把普通 SELECT 变成加共享锁的读。所有读都加锁，读写之间互相阻塞，吞吐会掉一个量级。官方说它主要用于 XA 事务和排查并发、死锁问题。</p>' },
      { h: '高频追问', html: '<ul><li><strong>RC 下会有幻读吗？</strong>会。官方写得直接：因为间隙锁被禁用，其他会话可以往间隙里插新行，所以 <em>phantom row problems may occur</em>。</li><li><strong>RR 下完全不幻读吗？</strong>不是。纯快照读看不到，纯当前读被间隙锁挡住，但同一事务里两者混用就会看到。这是最容易被追问倒的地方。</li><li><strong>RR 的快照是什么时候建立的？</strong>事务里第一次一致性读的时候，不是 <code>START TRANSACTION</code> 的时候。想要一开始就建快照可以用 <code>START TRANSACTION WITH CONSISTENT SNAPSHOT</code>。</li><li><strong>MVCC 和间隙锁各管什么？</strong>MVCC 管「读不加锁也能一致」，解决读读、读写不阻塞；间隙锁管「当前读时别人不能插进来」，解决幻读。两者是互补的，不是替代关系。</li><li><strong>为什么 RR 是 InnoDB 默认，而很多数据库默认是 RC？</strong>这是历史选择，不必深挖具体成因。答出「默认值是取舍，不是绝对更优」就够：RR 一致性强、但锁范围大、并发成本高；RC 并发好、但要靠业务或显式加锁保证一致性。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>直接说「RR 解决了幻读」。</strong>这是最常见的错。要么补上「快照读 vs 当前读」的限定，要么说「基本解决但有例外」。</li><li><strong>把不可重复读和幻读混为一谈。</strong>前者是同一行的值变了，后者是结果集的行数变了。区别决定了要不要间隙锁。</li><li><strong>以为 RC 也有间隙锁。</strong>官方明确 RC 下间隙锁只用于外键和唯一性检查。</li><li><strong>说 SERIALIZABLE 是加表锁。</strong>实际是把普通 SELECT 隐式变成 <code>FOR SHARE</code>，加的是行级共享锁。</li><li><strong>改 RC 却忘了 binlog 格式。</strong>官方要求 RC 必须配 row 格式，这是主从一致性的前提，答不出来会显得只懂一半。</li><li><strong>把快照的建立时机说成 BEGIN 时刻。</strong>是第一次一致性读的时刻。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MySQL 终极指南：三万字精华 100 问面试宝典', url: 'https://cloud.baidu.com/article/5379880', note: '把「可重复读级别下如何解决幻读」列为典型面试题，追问点是 Next-Key Lock 的组成' },
      { title: 'MySQL 面试题：存储引擎、索引、事务与复制', url: 'https://www.yestotheoffer.com/zh/blogs/mysql-interview-questions', note: '隔离级别与 MVCC 被列为事务篇必答题，说明考察点是「一致性 vs 并发性」的取舍' }
    ],
    refs: [
      { title: 'MySQL 8.4 Reference Manual - Transaction Isolation Levels', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html', supports: 'InnoDB 支持 SQL:1992 四种级别、默认 REPEATABLE READ；RR 下加锁读按是否唯一索引等值搜索决定锁记录还是锁区间；RC 下间隙锁只用于外键与唯一性检查、可能出现幻读、只支持 row 格式 binlog；SERIALIZABLE 在 autocommit 关闭时隐式转 FOR SHARE' },
      { title: 'MySQL 8.4 Reference Manual - Consistent Nonlocking Reads', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html', supports: 'RR 下所有一致性读读第一次读建立的快照；RC 下每次读建立新快照；快照只作用于 SELECT 不一定作用于 DML；事务更新或删除了其他事务已提交的行时这些变更对它可见；不建议在 RR 事务里混用加锁语句与普通 SELECT' },
      { title: 'MySQL 8.4 Reference Manual - Phantom Rows', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-next-key-locking.html', supports: '幻读定义；next-key locking 用于阻止幻行；关闭间隙锁会导致幻读' }
    ]
  },
  {
    id: 'mysql-innodb-locks',
    title: 'InnoDB 有哪些锁？间隙锁和 next-key lock 是怎么加上的？',
    category: '数据库',
    date: '2026-12-02',
    time: '13:47',
    read: 8,
    hot: true,
    tags: ['MySQL', 'InnoDB锁', '间隙锁', 'next-key lock'],
    summary: 'InnoDB 官方列了八类锁。核心是「行锁就是索引记录锁」：命中唯一索引等值只锁记录，其他情况锁区间，没走索引就锁所有扫到的行。',
    sections: [
      { h: '30 秒速答', html: '<p>官方文档里 InnoDB 的锁有八类：<strong>共享锁和排他锁（S/X）、意向锁（IS/IX）、记录锁、间隙锁、next-key lock、插入意向锁、AUTO-INC 锁、空间索引的谓词锁</strong>。</p><p>面试真正要答透的是三个：</p><ul><li><strong>记录锁</strong>：锁住一条索引记录。官方强调<strong>记录锁永远锁索引记录</strong>，表上没有索引时 InnoDB 会建一个隐藏聚簇索引来加锁。</li><li><strong>间隙锁</strong>：锁住两条索引记录之间的空隙（或第一条之前、最后一条之后）。它<strong>只阻止插入</strong>，不阻止别的事务在同一个间隙上加间隙锁。</li><li><strong>next-key lock</strong>：记录锁 + 该记录<strong>前面</strong>那个间隙的锁，是<strong>左开右闭</strong>区间。RR 下扫描索引用它，用来防幻读。</li></ul><p>一句话结论：<strong>加什么锁取决于「走的是不是唯一索引等值查询」，命中就只锁一行，不命中就锁一个区间，没走索引就锁住所有扫到的行。</strong></p>' },
      { h: '展开：加锁规则和几个反直觉点', html: '<p><strong>意向锁为什么存在。</strong>官方说 InnoDB 支持多粒度锁，为了让行锁和表锁能共存。假设要给整张表加 X 锁，如果没有意向锁，就得逐行检查有没有行锁；有了意向锁，只要看表上有没有 IS/IX 就够了。官方明确：<strong>意向锁不阻塞任何东西，除了全表请求</strong>（比如 <code>LOCK TABLES ... WRITE</code>）——它和行锁并不冲突。</p><p><strong>什么时候只加记录锁。</strong>官方给的条件很具体：<em>Gap locking is not needed for statements that lock rows using a unique index to search for a unique row</em>。用唯一索引（含主键）做等值查询且命中时，只锁那一行，不加间隙。但括号里有个补充：<strong>如果只用了多列唯一索引的部分列，仍然会加间隙锁</strong>。这是很多人漏掉的细节。</p><p><strong>间隙锁的三个反直觉点。</strong></p><ul><li>它是「纯抑制性」的（官方原话 <em>purely inhibitive</em>），唯一目的是阻止别人往间隙里插。</li><li><strong>间隙锁之间不冲突</strong>：A 拿着共享间隙锁、B 拿排他间隙锁，可以同时存在。官方解释了原因——记录被 purge 时不同事务持有的间隙锁需要合并，所以不能互斥。</li><li>共享间隙锁和排他间隙锁<strong>没有任何区别</strong>，功能一样。</li></ul><p><strong>next-key lock 的区间形状。</strong>官方给的例子：索引里有 10、11、13、20，可能的 next-key 区间是 <code>(-∞,10]</code>、<code>(10,11]</code>、<code>(11,13]</code>、<code>(13,20]</code>、<code>(20,+∞)</code>。最后一段是锁住最大值之后的间隙，官方说它锁的是一个叫 supremum 的伪记录——不是真实索引记录，实际效果是锁住最大索引值之后的间隙。</p><p><strong>插入意向锁干什么用。</strong>它是 INSERT 在真正插入前设的一种特殊间隙锁，作用是<strong>提高并发插入</strong>：多个事务往同一个间隙插不同位置时不用互等。官方例子是两个事务分别插 5 和 6，都在锁 4 到 7 之间的间隙，但互不阻塞。</p>' },
      { h: '场景与取舍', html: '<p><strong>没有索引会怎样。</strong>这是面试最爱追问的。UPDATE 或 <code>SELECT ... FOR UPDATE</code> 的条件没有索引，InnoDB 只能全表扫描，扫到的每一行都要加锁——效果上等同于锁全表。注意这不是官方的「锁升级」机制，InnoDB <strong>没有</strong>行锁自动升级成表锁这回事，是「扫了多少行就锁多少行」的自然结果。</p><p><strong>RC 和 RR 的锁差异。</strong>RC 下间隙锁被关闭（官方：只用于外键约束检查和唯一性检查），只锁索引记录本身，所以并发高、死锁少，但会幻读。RR 下用 next-key 锁住区间，防幻读，代价是间隙冲突多、更容易死锁。</p><p><strong>业务上怎么减少锁冲突。</strong></p><ul><li>更新条件必须有索引，否则等于全表锁。</li><li>事务尽量短，别在事务里做 RPC、发消息、等用户输入。</li><li>热点行（比如库存、账户余额）用「先更新后查询」或者乐观锁（版本号）替代长事务里的 <code>FOR UPDATE</code>。</li><li>批量更新按主键排序分批执行，减小单个事务的锁范围。</li></ul><p>取舍点：<strong>锁的范围和一致性是直接矛盾的。</strong>要强一致就得锁区间，锁区间就会阻塞插入。所以高并发场景常见的做法是把默认级别降到 RC，用业务层的乐观锁或唯一约束保证需要强一致的那几个点。</p>' },
      { h: '高频追问', html: '<ul><li><strong>行锁是怎么实现的？</strong>加在索引记录上的。表没有索引时用隐藏聚簇索引，所以「没有索引就没有行锁」这个说法不对——是「没有索引就锁了所有行」。</li><li><strong>间隙锁之间会互相阻塞吗？</strong>不会，这是它最反直觉的地方。会阻塞的是插入意向锁和间隙锁之间。</li><li><strong>唯一索引等值查询会加间隙锁吗？</strong>不会（命中时）。但只用了多列唯一索引的部分列时会加。</li><li><strong>next-key lock 是左开右闭还是左闭右开？</strong>左开右闭：锁住记录本身 + <strong>它前面</strong>的间隙，所以是 <code>(prev, cur]</code>。</li><li><strong>怎么看到底加了什么锁？</strong><code>SHOW ENGINE INNODB STATUS</code> 的 <code>TRANSACTIONS</code> 段，或者 <code>performance_schema.data_locks</code>，里面会显示 <code>lock_mode X locks rec but not gap</code> 这类字样。</li><li><strong>意向锁会和行锁冲突吗？</strong>不会。意向锁只阻塞全表级的 S/X 请求。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>说「行锁会升级成表锁」。</strong>InnoDB 没有锁升级机制。看起来像锁表，是因为没走索引、扫了全表、给每一行都加了锁。</li><li><strong>说间隙锁之间互斥。</strong>反了。间隙锁之间完全兼容，只与插入意向锁冲突。</li><li><strong>说唯一索引等值查询也加间隙锁。</strong>命中时只加记录锁。</li><li><strong>说 RC 下没有任何间隙锁。</strong>外键检查和唯一性检查还会用。</li><li><strong>把 next-key lock 说成「锁记录和它后面的间隙」。</strong>是<strong>前面</strong>的间隙。记不住就想区间形状 <code>(prev, cur]</code>。</li><li><strong>忽略插入意向锁。</strong>它才是间隙场景下死锁的主要来源——两个事务在不同间隙位置插入才不冲突，位置相同就会等。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MySQL 锁全解：从行锁到死锁，一次讲透所有面试考点', url: 'https://devpress.csdn.net/v1/article/detail/161293608', note: '把「行锁什么时候变表锁」「临键锁怎么解决幻读」列为锁篇两问，并指出行锁变表锁是效果上的等价而非机制' },
      { title: 'MySQL 锁等待与死锁根治全攻略', url: 'https://developer.cloud.tencent.com/article/2651539', note: '列出记录锁、间隙锁、临键锁、插入意向锁的生效规则，说明面试追问落在「哪种场景加哪种锁」' }
    ],
    refs: [
      { title: 'MySQL 8.4 Reference Manual - InnoDB Locking', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html', supports: '八类锁的官方定义；意向锁只阻塞全表请求；记录锁永远锁索引记录、无索引时用隐藏聚簇索引；唯一索引等值查询不需要间隙锁但多列唯一索引只用部分列时需要；间隙锁纯抑制、彼此兼容、S/X 无区别；next-key 为记录锁加前面间隙；插入意向锁提高并发插入；RC 下间隙锁只用于外键与唯一性检查' },
      { title: 'MySQL 8.4 Reference Manual - Phantom Rows', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-next-key-locking.html', supports: 'next-key 区间示例 (-∞,10] 到 (20,+∞)；supremum 伪记录；RR 下扫描索引用 next-key lock 防幻行' }
    ]
  },
  {
    id: 'mysql-deadlock',
    title: 'MySQL 死锁是怎么产生的？线上怎么排查和避免？',
    category: '数据库',
    date: '2026-12-02',
    time: '13:45',
    read: 6,
    hot: false,
    tags: ['MySQL', '死锁', '锁等待', '排查'],
    summary: '死锁是写操作互等，和隔离级别无关。InnoDB 默认开检测、发现就回滚一个事务，所以应用必须能重试；排查靠 SHOW ENGINE INNODB STATUS 的最近一次死锁段。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>死锁定义</strong>（官方原文）：多个事务都无法继续，因为每个事务都持有另一个事务需要的锁。</p><p><strong>产生条件</strong>：互斥、请求并保持、不可剥夺、循环等待。落到 MySQL 上就是两种典型场景——多个事务<strong>按相反顺序</strong>锁多张表或大范围行；多个事务在索引区间和间隙上分别拿到一部分锁，形成环。</p><p><strong>InnoDB 的处理</strong>：检测默认开启，发现死锁就<strong>回滚其中一个事务</strong>作为牺牲者，返回错误码 1213。所以<strong>应用必须能重试</strong>，这不是可选优化。</p><p><strong>官方给的关键判断</strong>：死锁概率<strong>与隔离级别无关</strong>——隔离级别改的是读行为，而死锁来自写操作。</p>' },
      { h: '展开：检测、超时和排查手段', html: '<p><strong>检测和超时是两套机制。</strong>官方说：<code>innodb_deadlock_detect</code> 开启（默认）时，InnoDB 主动检测环并回滚一个事务；关掉检测后，就靠 <code>innodb_lock_wait_timeout</code> 超时来回滚。也就是说，关掉检测不会让死锁消失，只是把「几毫秒内发现」变成「等几十秒超时」。</p><p><strong>为什么必须重试。</strong>官方原话大意是：即使你的应用逻辑正确，也必须处理事务需要重试的情况。因为回滚哪个事务是数据库决定的，你的代码没法预知自己会不会被选中。生产代码里 <code>Deadlock found when trying to get lock; try restarting transaction</code> 这个错误必须捕获并重试，且重试次数要有上限、要加退避。</p><p><strong>排查三个入口。</strong></p><ul><li><code>SHOW ENGINE INNODB STATUS</code>：看 <code>LATEST DETECTED DEADLOCK</code> 段，里面有两个事务各自执行的 SQL、持有和等待的锁、以及最终谁被回滚。</li><li><code>innodb_print_all_deadlocks=ON</code>：官方说的，把所有死锁信息打到 error log。只看 STATUS 只能看到最近一次，容易被覆盖。</li><li><code>performance_schema.data_locks</code> 和 <code>data_lock_waits</code>：看当前谁在等谁，适合排查「卡住不动」的锁等待。</li></ul><p><strong>锁等待和死锁要分清。</strong>锁等待是单向的，等对方提交就结束，最多等到超时；死锁是环，没人会主动释放，必须靠检测打破。线上表现为「接口变慢」的多半是锁等待，「报错 1213」的才是死锁。</p>' },
      { h: '场景与取舍', html: '<p><strong>典型死锁一：顺序相反。</strong>事务 A 先更新订单再更新库存，事务 B 先更新库存再更新订单，并发时就成环。解法很土但有效：<strong>全局约定访问顺序</strong>，比如永远先订单后库存，或者按主键大小排序后再批量更新。</p><p><strong>典型死锁二：间隙冲突。</strong>两个事务都执行 <code>SELECT ... FOR UPDATE</code> 锁了同一个区间（间隙锁互不冲突，所以都能拿到），然后都往这个区间插入，插入意向锁和对方的间隙锁冲突，互相等。这种死锁只在 RR 下容易出现，降到 RC 会明显减少。</p><p><strong>典型死锁三：唯一键冲突。</strong>并发插入同一个唯一键时，插入意向锁和唯一性检查产生的锁会互等。业务上常见于「先查再插」的写法——查的时候没锁住不存在的那一行，插入时才发现冲突。</p><p><strong>怎么避免，按性价比排序：</strong></p><ol><li>事务尽量短，别在事务里做 RPC、发消息、写日志文件。</li><li>更新条件必须走索引，否则锁范围从几行变成全表。</li><li>统一加锁顺序，批量操作先排序。</li><li>能用唯一约束或乐观锁解决的，不要用 <code>FOR UPDATE</code> 悲观锁。</li><li>热点行考虑串行化到队列，或者拆成多行分片来降低冲突。</li></ol><p>取舍：<strong>降低隔离级别能减少间隙类死锁，但会带来幻读；加索引能缩小锁范围，但增加写开销。</strong>没有一刀切的方案，要看这条链路能不能接受最终一致。</p>' },
      { h: '高频追问', html: '<ul><li><strong>死锁和隔离级别有关系吗？</strong>官方明确说没有。隔离级别影响读，死锁来自写。但降 RC 确实能减少「间隙类」死锁，因为间隙锁被关了——这两句话不矛盾，一个是概率来源，一个是具体机制。</li><li><strong>死锁会自动解决吗？</strong>会，检测到就回滚一个。但这是「以失败换前进」，不是「问题解决了」。</li><li><strong><code>innodb_lock_wait_timeout</code> 默认多少？</strong>官方默认 50 秒。这个值意味着关掉死锁检测后，最坏要卡 50 秒，所以生产基本都开着检测。</li><li><strong>怎么知道哪个事务被回滚了？</strong>死锁日志里 <code>WE ROLL BACK TRANSACTION (1)</code> 这样的行会指明；应用侧收到 1213 错误码。</li><li><strong>死锁和锁等待超时的错误码一样吗？</strong>不一样。死锁是 1213（<code>ER_LOCK_DEADLOCK</code>），锁等待超时是 1205（<code>ER_LOCK_WAIT_TIMEOUT</code>），处理策略也不同。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>说「降低隔离级别就不会有死锁」。</strong>官方明确死锁概率与隔离级别无关，RC 只是减少了间隙锁这一类诱因。</li><li><strong>不做重试。</strong>被回滚是正常现象，不重试就是把偶发失败暴露给用户。</li><li><strong>只看 <code>SHOW ENGINE INNODB STATUS</code>。</strong>它只保留最近一次死锁，高频死锁会被覆盖，要开 <code>innodb_print_all_deadlocks</code>。</li><li><strong>把锁等待当死锁。</strong>一个是等，一个是环。诊断方向和修复手段完全不同。</li><li><strong>说死锁只能在多表场景出现。</strong>单表不同顺序更新不同行一样能死锁，间隙冲突也是单表内的。</li><li><strong>忽略「没有索引」这个放大器。</strong>没走索引时锁的范围是全表扫到的所有行，死锁概率被显著放大。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MySQL 锁全解：从行锁到死锁，一次讲透所有面试考点', url: 'https://devpress.csdn.net/v1/article/detail/161293608', note: '把死锁的产生条件、排查方式（SHOW ENGINE INNODB STATUS）、避免手段列为锁篇收尾必答' },
      { title: 'MySQL 面试题：存储引擎、索引、事务与复制', url: 'https://www.yestotheoffer.com/zh/blogs/mysql-interview-questions', note: '死锁题的标准追问是「应用应该怎么做」，答案落在重试和访问顺序' }
    ],
    refs: [
      { title: 'MySQL 8.4 Reference Manual - Deadlocks in InnoDB', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks.html', supports: '死锁定义；可按相反顺序锁多表或锁索引区间与间隙产生；官方给出四条降低死锁的建议；死锁概率不受隔离级别影响；检测默认开启并回滚一个事务；关闭检测则依赖 innodb_lock_wait_timeout；应用必须处理重试；SHOW ENGINE INNODB STATUS 看最近一次；innodb_print_all_deadlocks 打印全部' },
      { title: 'MySQL 8.4 Reference Manual - InnoDB Locking', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html', supports: '间隙锁彼此兼容、只与插入意向锁冲突，是间隙类死锁的成因' }
    ]
  },
  {
    id: 'mysql-slow-sql-tuning',
    title: '一条慢 SQL，你会怎么排查和优化？',
    category: '数据库',
    date: '2026-12-02',
    time: '13:43',
    read: 8,
    hot: true,
    tags: ['MySQL', '慢查询', 'SQL优化', '排查流程'],
    summary: '按「定位 → 看计划 → 判断瓶颈 → 分层优化」四步走，先确认是锁等待还是真的扫描多。优化顺序是先改 SQL 和索引，最后才考虑加缓存、分库分表。',
    sections: [
      { h: '30 秒速答', html: '<p>给一套可复述的四步流程：</p><ol><li><strong>定位</strong>：慢查询日志找出来源，<code>mysqldumpslow</code> 归类去重，先看出现次数多、总耗时高的，而不是单次最慢的。</li><li><strong>看计划</strong>：<code>EXPLAIN</code> 看 <code>type</code>、<code>key</code>、<code>rows</code>、<code>Extra</code>，判断是没走索引、走了但扫太多、还是要额外排序建临时表。</li><li><strong>判断瓶颈在哪一层</strong>：先看 <code>Lock_time</code> 高不高——高说明不是查询慢，是等锁；再看 <code>Rows_examined</code> 与 <code>Rows_sent</code> 的比例，比例悬殊说明扫了大量无用行。</li><li><strong>分层优化</strong>：SQL 改写 → 索引设计 → 表结构 → 架构（缓存、读写分离、归档、分片）。顺序别倒过来。</li></ol><p>一句话结论：<strong>「加索引」不是第一反应，先证明瓶颈确实在扫描行数上。</strong></p>' },
      { h: '展开：每一步具体看什么', html: '<p><strong>第一步：慢日志怎么开、怎么看。</strong>几个官方细节值得记住——慢查询日志<strong>默认是关闭的</strong>；<code>long_query_time</code> 最小值 0、<strong>默认 10 秒</strong>；默认不记录管理语句，也<strong>不记录不走索引的查询</strong>，要记需要打开 <code>log_queries_not_using_indexes</code>。最后这条要小心：官方明确警告打开后日志会快速增长，可以用 <code>log_throttle_queries_not_using_indexes</code> 限制每分钟条数。</p><p>日志里每行有四个基础字段：<code>Query_time</code>（执行秒数）、<code>Lock_time</code>（拿锁耗时）、<code>Rows_sent</code>（返回给客户端的行数）、<code>Rows_examined</code>（Server 层检查的行数）。官方特别说明两点：<strong>获取初始锁的时间不算进执行时间</strong>，以及语句是执行完、锁都释放后才写日志的，所以日志顺序可能和执行顺序不同。</p><p><strong>第二步：EXPLAIN 主要看四个地方。</strong></p><ul><li><code>type</code>：出现 <code>ALL</code> 就是全表扫描，<code>index</code> 是扫整个索引，都算信号。</li><li><code>key</code> 是 <code>NULL</code>：没走索引，或者优化器主动放弃了。</li><li><code>rows</code>：官方说这是「认为必须检查的行数」，InnoDB 下是估算值，可能不准。</li><li><code>Extra</code>：<code>Using filesort</code> 表示额外排序、<code>Using temporary</code> 表示建了临时表，官方直接建议盯住这两个值。</li></ul><p><strong>第三步：区分「扫得多」和「等得久」。</strong>如果 <code>Rows_examined</code> 十万、<code>Rows_sent</code> 二十，问题是扫描；如果 <code>Rows_examined</code> 只有几十但 <code>Query_time</code> 几十秒、<code>Lock_time</code> 很高，问题是锁等待，去查长事务和没提交的事务，加索引一点用都没有。</p><p><strong>第四步：分层优化，从便宜到贵。</strong></p><ul><li><strong>SQL 改写</strong>：去掉列上的函数和运算、避免隐式类型转换、<code>SELECT *</code> 换成具体列、大 <code>IN</code> 拆批、深分页改游标或延迟关联。</li><li><strong>索引</strong>：补联合索引（等值列在前、范围列在后）、做成覆盖索引、利用索引下推减少回表、确认 <code>ORDER BY</code> 能复用索引顺序。</li><li><strong>表结构</strong>：字段类型收窄（能 <code>INT</code> 不用 <code>BIGINT</code>，能 <code>TINYINT</code> 不用 <code>INT</code>）、大字段拆表、冗余高频字段。</li><li><strong>架构</strong>：热点查询加缓存、读走从库、历史数据归档、超大表分片。</li></ul>' },
      { h: '场景与取舍', html: '<p><strong>有些「慢」是优化器故意的。</strong>官方说得很清楚：当查询需要访问表里大部分行时，<strong>顺序读比走索引更快</strong>，因为顺序读把磁盘寻道降到最低。所以「明明有索引却不走」不一定是坏事，可能是优化器算过成本。硬加 <code>FORCE INDEX</code> 有时反而更慢。</p><p><strong>加索引的代价要能说出来。</strong>每个索引都是一棵树：占空间、每次写入要维护、更新索引列还要改索引页。<strong>一个高频更新的表上堆五六个索引，写入性能会明显下降。</strong>所以面试回答「加索引」之后，一定要补一句「要评估写放大和空间成本」。</p><p><strong>改不动 SQL 的时候怎么办。</strong>老系统里 SQL 在存储过程或 ORM 生成，改代码风险大。可以做的是：加覆盖索引让原 SQL 少回表；用 <code>optimizer_switch</code> 或 index hint 引导执行计划；在上层加缓存把 QPS 压下去；把报表类查询挪到只读从库。</p><p><strong>什么情况优化到头了。</strong>单表几亿行、查询模式又多又散，索引怎么建都是「顾此失彼」。这时该谈的是分区、归档、冷热分离、分库分表——但要先说清代价：分片键选错会比优化前更惨，跨片查询和分布式事务都是新问题。</p>' },
      { h: '高频追问', html: '<ul><li><strong>怎么找到最该优化的那条 SQL？</strong>别只看单次最慢的。按「总耗时 = 单次耗时 × 调用次数」排，一个 200ms 但每秒调 100 次的 SQL，比一个 5 秒但一天一次的重要得多。<code>mysqldumpslow</code> 就是干这个的——按模式归类并统计次数与耗时。</li><li><strong><code>rows</code> 不准怎么办？</strong>它是基于统计信息的估算。统计信息旧了就 <code>ANALYZE TABLE</code> 更新；想确认真实行数用 <code>EXPLAIN ANALYZE</code>，它会真的执行语句，输出每个迭代器的实际返回行数和耗时。</li><li><strong><code>EXPLAIN ANALYZE</code> 和 <code>EXPLAIN</code> 的区别？</strong>前者会真的执行语句，给出实际耗时和实际行数，用来对比「优化器以为的」和「实际发生的」；官方明确它只支持 <code>TREE</code> 格式，且可以用 <code>KILL QUERY</code> 中断。</li><li><strong>索引建了还是慢？</strong>三种可能：类型不匹配导致用不上；用了但回表太多（该做覆盖索引）；用了但排序还在 filesort（索引顺序和 <code>ORDER BY</code> 对不上）。</li><li><strong><code>count(*)</code> 慢怎么办？</strong>InnoDB 不存精确行数，要真数。业务上能用近似值（<code>SHOW TABLE STATUS</code> 的 rows）或计数表就用，别每页都精确 <code>count</code>。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>上来就说加索引。</strong>没确认瓶颈在扫描行数之前，加索引可能是无效动作。</li><li><strong>忽略 <code>Lock_time</code>。</strong>锁等待被当成慢查询，方向完全错了。</li><li><strong>以为慢日志默认开着。</strong>官方明确默认关闭、<code>long_query_time</code> 默认 10 秒。生产上不主动调，根本抓不到 200ms 的「慢」查询。</li><li><strong>只优化单条最慢的 SQL。</strong>不看调用次数，优化收益可能接近于零。</li><li><strong>强行 <code>FORCE INDEX</code>。</strong>优化器选全表扫有时是对的，硬改会翻车。</li><li><strong>只谈技术手段，不谈代价。</strong>不提写放大、空间、分片复杂度，显得没做过真实系统。</li></ul>' }
    ],
    sourceHints: [
      { title: '常考题：生产环境出现慢 SQL，该如何优化？', url: 'https://stack.i-tudou.com/devpedia-hub/interview/career-planning/knowledge-notes/mysql/slow-sql-optimization-interview.html', note: '这类题的标准答法是「定位 → 分析 → 索引 → SQL 改写 → 架构」，并强调不要一上来就加索引' },
      { title: 'MySQL 常见面试题汇总', url: 'https://devpress.csdn.net/v1/article/detail/158837483', note: '把 EXPLAIN 分析、慢查询日志、优化建议列为 SQL 优化篇三段，说明考察是流程而非单点' }
    ],
    refs: [
      { title: 'MySQL 8.4 Reference Manual - The Slow Query Log', url: 'https://dev.mysql.com/doc/refman/8.4/en/slow-query-log.html', supports: '慢日志默认关闭；long_query_time 默认 10 秒；默认不记录管理语句与不走索引的查询；log_throttle_queries_not_using_indexes 限流；获取初始锁时间不计入执行时间；Query_time/Lock_time/Rows_sent/Rows_examined 字段含义；mysqldumpslow 用于归类汇总' },
      { title: 'MySQL 8.4 Reference Manual - How MySQL Uses Indexes', url: 'https://dev.mysql.com/doc/refman/8.4/en/mysql-indexes.html', supports: '当查询访问大部分行时顺序读比走索引更快，解释了优化器主动放弃索引的现象' },
      { title: 'MySQL 8.4 Reference Manual - EXPLAIN Statement', url: 'https://dev.mysql.com/doc/refman/8.4/en/explain.html', supports: 'EXPLAIN ANALYZE 会实际执行语句并给出各迭代器的实际行数与耗时；仅支持 TREE 格式；可用 KILL QUERY 中断；ANALYZE TABLE 更新统计信息影响优化器选择' }
    ]
  },
  {
    id: 'mysql-explain',
    title: 'EXPLAIN 怎么看？重点看哪几列？',
    category: '数据库',
    date: '2026-12-02',
    time: '13:41',
    read: 6,
    hot: true,
    tags: ['MySQL', 'EXPLAIN', '执行计划', 'SQL优化'],
    summary: '按「type 看访问方式 → key 看用没用索引 → key_len 看用了几列 → rows 看扫多少 → Extra 看有没有额外排序或临时表」这个顺序读，一列一列对症。',
    sections: [
      { h: '30 秒速答', html: '<p>五列定生死，按这个顺序看：</p><ol><li><code>type</code>：访问方式。<code>ALL</code> 是全表扫、<code>index</code> 是扫全索引，都算差；<code>range</code>、<code>ref</code>、<code>eq_ref</code>、<code>const</code> 依次变好。</li><li><code>key</code>：实际用了哪个索引。是 <code>NULL</code> 就是没用索引。</li><li><code>key_len</code>：用了几列、多长。联合索引上这个值能算出「到底用上了前几列」。</li><li><code>rows</code>：估算要检查多少行。越小越好，但它是估算值。</li><li><code>Extra</code>：<code>Using filesort</code>（额外排序）、<code>Using temporary</code>（建临时表）是两个红灯；<code>Using index</code> 是绿灯（覆盖索引）；<code>Using index condition</code> 是索引下推。</li></ol><p>一句话结论：<strong><code>type</code> 和 <code>rows</code> 判断「扫得多不多」，<code>Extra</code> 判断「有没有额外开销」，<code>key_len</code> 判断「索引用得够不够」。</strong></p>' },
      { h: '展开：type 的完整排序和各列细节', html: '<p><strong><code>type</code> 的官方排序。</strong>官方原文说这个列表是「从最好到最差」排列的，完整是：<code>system</code> → <code>const</code> → <code>eq_ref</code> → <code>ref</code> → <code>fulltext</code> → <code>ref_or_null</code> → <code>index_merge</code> → <code>unique_subquery</code> → <code>index_subquery</code> → <code>range</code> → <code>index</code> → <code>ALL</code>。</p><p>几个要能解释清楚：</p><ul><li><code>const</code>：最多一行匹配，优化阶段就能定下来。</li><li><code>eq_ref</code>：联表时用唯一索引或主键匹配，每行只匹配一行——这是联表能达到的最好情况。</li><li><code>ref</code>：用非唯一索引的等值匹配，可能匹配多行。</li><li><code>range</code>：索引范围扫描，<code>&gt;</code>、<code>&lt;</code>、<code>BETWEEN</code>、<code>IN</code> 都归这。</li><li><code>index</code>：扫整个索引树。比 <code>ALL</code> 好一点（索引通常比表小），但仍然是把索引全扫一遍。</li><li><code>ALL</code>：全表扫，最差。</li></ul><p><strong><code>key</code> 和 <code>possible_keys</code> 不一致说明什么。</strong><code>possible_keys</code> 是「理论上能用的索引」，<code>key</code> 是「实际选的」。官方还提了个反直觉的情况：<code>key</code> 里可能出现不在 <code>possible_keys</code> 中的索引——因为查询要的列全在这个索引里，虽然不能用来定位行，但扫这个索引比扫表便宜。这就是覆盖索引的另一种体现。</p><p><strong><code>key_len</code> 怎么算。</strong>它是实际使用的键长度，可以推断联合索引用了几列。有个官方细节：<strong>允许 NULL 的列，键长度会比 NOT NULL 多 1 字节</strong>。所以看到 <code>key_len</code> 差了 1，可能只是因为多了一列且这列可空。</p><p><strong><code>rows</code> 和 <code>filtered</code>。</strong><code>rows</code> 是估算的检查行数，InnoDB 下是估算值。官方说 <code>rows × filtered</code> 才是「和下一张表关联的行数」。所以 <code>filtered</code> 很低（比如 10%）说明这个条件下大部分行会被过滤掉——如果它在索引里就能过滤（ICP），收益会很大。</p>' },
      { h: '场景与取舍', html: '<p><strong>看到 <code>Using filesort</code> 怎么办。</strong>先确认能不能让 <code>ORDER BY</code> 复用索引顺序。官方列了用不上索引的几种典型情况：<code>ORDER BY</code> 的列来自不同索引、在索引里不连续、排序用的索引和取行用的索引不是同一个、排序里带表达式（<code>ORDER BY ABS(key)</code>）、只索引了列的前缀。<strong>对策</strong>：把 <code>WHERE</code> 的等值列和 <code>ORDER BY</code> 的列组成联合索引，等值在前。</p><p><strong>看到 <code>Using temporary</code> 怎么办。</strong>官方说典型场景是 <code>GROUP BY</code> 和 <code>ORDER BY</code> 用了不同的列。可以尝试让分组和排序复用同一个索引顺序，或者用 <code>ORDER BY NULL</code> 去掉不需要的排序（注意 MySQL 8.4 起 <code>GROUP BY</code> 不再隐式排序，这个技巧基本失效了）。</p><p><strong>估算和实际差很远怎么办。</strong><code>EXPLAIN</code> 给的是估算，<code>rows</code> 基于统计信息。统计信息过期就 <code>ANALYZE TABLE</code>；想确认真实情况用 <code>EXPLAIN ANALYZE</code>——官方说它会执行语句，输出每个迭代器的实际返回行数、首次出结果的时间、各迭代器耗时。注意它只支持 <code>TREE</code> 格式，且会真的跑一遍，别在大表上随手执行。</p><p><strong>格式选择。</strong><code>TRADITIONAL</code> 表格最常用；<code>JSON</code> 能看成本明细；<code>TREE</code> 更像执行树，配合 <code>ANALYZE</code> 只能用它。</p>' },
      { h: '高频追问', html: '<ul><li><strong><code>type=index</code> 和 <code>ALL</code> 有什么区别？</strong><code>index</code> 扫的是整棵索引树，<code>ALL</code> 扫的是整张表。索引通常比表小（尤其覆盖索引），所以 <code>index</code> 略好，但本质都是全扫。</li><li><strong><code>key</code> 是 <code>NULL</code> 但有 <code>Using where</code> 说明什么？</strong>没走索引，靠 <code>WHERE</code> 逐行过滤。基本上是全表扫。</li><li><strong><code>Using index</code> 和 <code>Using index condition</code> 能同时出现吗？</strong>一般不会。官方明确说用了 ICP 时显示 <code>Using index condition</code> 而不显示 <code>Using index</code>，因为 ICP 的前提是还要读整行。</li><li><strong><code>filtered</code> 有什么用？</strong>看条件下推的效率。值越低说明越多的行在这个条件上被过滤，如果这些条件能用索引判断（ICP），收益明显。</li><li><strong>为什么 <code>rows</code> 很小但查询还是慢？</strong>可能瓶颈不在扫描，而在排序、临时表、回表随机 IO、或者锁等待。看 <code>Extra</code> 和慢日志的 <code>Lock_time</code>。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>只看 <code>type</code> 不看 <code>rows</code>。</strong><code>type=range</code> 也可能扫一百万行。</li><li><strong>把 <code>type</code> 的排序背错。</strong>官方顺序里 <code>range</code> 比 <code>index</code> 好，但比 <code>index_merge</code> 差——别记成「range 一定优于 index」这种孤立的结论。</li><li><strong>把 <code>rows</code> 当真实行数。</strong>官方明确 InnoDB 下是估算，可能不准。</li><li><strong>在线上大表随手跑 <code>EXPLAIN ANALYZE</code>。</strong>它会真的执行语句。</li><li><strong>看到 <code>Using filesort</code> 就以为一定会落盘。</strong>它可能完全在内存里完成，关键是 <code>sort_buffer_size</code> 够不够；落盘与否要看优化器 trace 里的 <code>filesort_summary</code>。</li><li><strong>以为 <code>key</code> 一定来自 <code>possible_keys</code>。</strong>官方明确可能是另一个覆盖索引。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MySQL 常见面试题汇总', url: 'https://devpress.csdn.net/v1/article/detail/158837483', note: 'EXPLAIN 关键字段（type、key、rows、Extra）被列为 SQL 优化篇必答，并强调 type 从差到好的排序' },
      { title: 'MySQL 面试通关指南：30 个高频问题深度解析', url: 'https://cloud.baidu.com/article/5702601', note: '把「通过 EXPLAIN 分析执行计划，重点关注 type 与 key」写成固定话术，说明考察点在读数方法' }
    ],
    refs: [
      { title: 'MySQL 8.4 Reference Manual - EXPLAIN Output Format', url: 'https://dev.mysql.com/doc/refman/8.4/en/explain-output.html', supports: 'type 取值从最好到最差的官方顺序；possible_keys 与实际 key 可能不同、key 可能来自覆盖索引；key_len 可判断用了几列、可空列多 1 字节；rows 为 InnoDB 估算值；rows × filtered 为与下一表关联的行数；Using index / Using where / Using filesort / Using temporary / Using index condition 的官方定义；官方建议盯住 filesort 与 temporary' },
      { title: 'MySQL 8.4 Reference Manual - ORDER BY Optimization', url: 'https://dev.mysql.com/doc/refman/8.4/en/order-by-optimization.html', supports: '无法用索引满足 ORDER BY 时执行 filesort；官方列出用不上索引的多种情况；sort_buffer_size 与临时文件；EXPLAIN 的 Using filesort 指示是否走索引排序' },
      { title: 'MySQL 8.4 Reference Manual - EXPLAIN Statement', url: 'https://dev.mysql.com/doc/refman/8.4/en/explain.html', supports: 'EXPLAIN ANALYZE 实际执行并输出各迭代器实际行数与耗时；仅支持 TREE 格式；可用 KILL QUERY 终止' }
    ]
  },
  {
    id: 'mysql-deep-pagination',
    title: '深分页 LIMIT 100000, 20 为什么慢？怎么优化？',
    category: '数据库',
    date: '2026-12-02',
    time: '13:39',
    read: 6,
    hot: false,
    tags: ['MySQL', '深分页', 'LIMIT', '延迟关联'],
    summary: '慢的原因是语义决定的：必须先产出前 10 万行再丢掉，加索引也省不掉这个前提。三种解法：游标分页、延迟关联、业务上限页数。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>为什么慢</strong>：<code>LIMIT 100000, 20</code> 的语义是「跳过前 10 万行，取 20 行」。要跳过就得先知道前 10 万行是什么，所以数据库必须先定位或产出这 10 万行，再把它们扔掉。<strong>成本随 offset 线性增长，加索引也改变不了「必须走过前 10 万行」这个前提</strong>——最多是让走过的过程变快一点。</p><p>如果是 <code>ORDER BY 非索引列</code>，还要更贵：得先把所有匹配行排序，才能知道前 10 万行是谁。</p><p><strong>三种解法</strong>：</p><ul><li><strong>游标分页（keyset）</strong>：<code>WHERE id &gt; 上一页最后一条 ORDER BY id LIMIT 20</code>，每次都是索引定位，扫的行数和页码无关。</li><li><strong>延迟关联</strong>：子查询在覆盖索引上拿到 20 个主键，再回表取整行，减少宽行回表次数。</li><li><strong>业务限制</strong>：干脆不让人翻到第 5000 页，加筛选条件或改用搜索。</li></ul>' },
      { h: '展开：慢在哪一步，三种解法各解决什么', html: '<p><strong>先说官方对 LIMIT 的优化，正好能反证这个问题。</strong>官方在 LIMIT 优化页说：<code>LIMIT</code> 配合 <code>ORDER BY</code> 时，「找到排序结果的前 <code>row_count</code> 行就停止排序，而不是排完整个结果」。<strong>这个措辞值得琢磨：<code>row_count</code> 是 <code>LIMIT</code> 最后要返回的行数（即 <code>LIMIT M,N</code> 里的 N），不是 offset + N。</strong>所以 <code>LIMIT 20</code> 能提前终止，而 <code>LIMIT 100000, 20</code> 实际要产出 100020 行才敢停。提前终止这个优化在大 offset 下基本失效，这就是深分页慢的结构性原因。</p><p><strong>解法一：游标分页。</strong>把「第几页」换成「从哪一条之后」：</p><pre><code>-- 慢：扫描量随 offset 增长\nSELECT id, order_no, created_at FROM orders\nORDER BY id LIMIT 100000, 20;\n\n-- 快：索引定位，扫 20 行\nSELECT id, order_no, created_at FROM orders\nWHERE id &gt; 100000\nORDER BY id LIMIT 20;</code></pre><p>代价很明确：<strong>不能跳页</strong>。用户要从第 1 页直接跳第 5000 页，游标分页做不到。另外如果排序字段有重复值，必须用「排序字段 + 主键」做二元组游标，否则同一秒创建的订单会漏或重。</p><p><strong>解法二：延迟关联。</strong>核心是「先只取主键，再回表」：</p><pre><code>SELECT o.* FROM orders o\nINNER JOIN (\n  SELECT id FROM orders ORDER BY created_at LIMIT 100000, 20\n) t ON o.id = t.id;</code></pre><p>子查询只取 <code>id</code>，如果 <code>created_at</code> 有索引，这一步走的是覆盖索引，不需要回表；外层只对 20 个 id 回表。<strong>它没有消除「扫 10 万行」的成本，消除的是「10 万次宽行回表」的成本。</strong>所以它在大宽表上收益明显，在窄表上收益有限。</p><p><strong>解法三：业务层限制。</strong>官方在 LIMIT 优化页提醒过一件事：查询结果里如果有 <code>ORDER BY</code> 列相同的行，返回顺序是不确定的，加 <code>LIMIT</code> 前后可能不一致。要稳定就得多带一个唯一列排序，比如 <code>ORDER BY category, id</code>。这提示了一件事：<strong>分页本身要求全序，没有唯一键参与排序的分页结果是不稳定的</strong>——这比性能问题更该先修。</p>' },
      { h: '场景与取舍', html: '<p><strong>后台管理列表</strong>：通常需要跳页、需要总数。用延迟关联 + 限制最大页数（比如只允许翻到第 100 页），报表类需求引导用户加时间范围筛选。</p><p><strong>App 信息流</strong>：天然是「下拉加载更多」，用游标分页最合适，性能稳定、不会因为别人插入数据导致重复项。</p><p><strong>导出场景</strong>：不要用分页导。改用按主键区间分批拉（<code>WHERE id BETWEEN ? AND ?</code>），每批几千行，避免长事务和大结果集。</p><p><strong>要不要真的返回总数。</strong><code>COUNT(*)</code> 在 InnoDB 上要真扫。如果前端只需要「有没有下一页」，用 <code>LIMIT n+1</code> 多取一条来判断，比 count 便宜得多。</p><p>取舍总结：<strong>游标分页性能最好但不能跳页；延迟关联兼容跳页但仍有扫描成本；限制页数最省事但影响产品体验。</strong>这三个不是互斥的，实际项目里常常是「默认游标 + 后台延迟关联 + 全局最大页数」。</p>' },
      { h: '高频追问', html: '<ul><li><strong>加了索引为什么还慢？</strong>索引只让「走过前 10 万行」更快，不能让这 10 万行走掉。如果 <code>ORDER BY</code> 的列没索引，还要额外排序，更慢。</li><li><strong><code>LIMIT 100000, 20</code> 和 <code>LIMIT 20 OFFSET 100000</code> 有区别吗？</strong>没有，是同一种语法的两种写法。</li><li><strong>延迟关联为什么有效？</strong>把「扫描 10 万行宽行」变成「扫描 10 万行索引条目 + 20 次回表」。索引条目比整行小得多，顺序 IO 也便宜。</li><li><strong>游标分页的排序字段有重复怎么办？</strong>用 <code>(排序字段, 主键)</code> 联合游标，条件写成 <code>WHERE (created_at, id) &gt; (?, ?)</code>，并建对应联合索引。</li><li><strong>能靠 <code>SQL_CALC_FOUND_ROWS</code> 省一次查询吗？</strong>不建议。官方在 LIMIT 优化页提到这个选项，但同时说明了代价：一旦用它，MySQL <strong>就不能在取够所需行数后提前终止</strong>，必须把结果算完。这通常比单独跑一次 <code>COUNT</code> 更慢。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>说「加索引就能解决深分页」。</strong>索引只降低单位成本，不改变线性增长的扫描量。</li><li><strong>把延迟关联说成「消除了扫描」。</strong>它消除的是宽行回表，索引仍然要扫过 offset 那么多条。</li><li><strong>忽略「返回顺序不确定」这个前提。</strong><code>ORDER BY</code> 列有重复值时，翻页可能漏数据或重复，先给排序加唯一列。</li><li><strong>游标分页还用 offset 语义做前端交互。</strong>游标不能跳页，产品上要先对齐。</li><li><strong>以为官方给过「大 offset 慢」的定量结论。</strong>官方 LIMIT 优化页讲的是「提前终止排序」等机制，深分页的性能问题是工程实践总结，别假称引用。</li><li><strong>导出用分页。</strong>深分页导出既慢又可能因为并发写入漏数据。</li></ul>' }
    ],
    sourceHints: [
      { title: 'LIMIT 分页的性能优化：深分页到底慢在哪？', url: 'https://cloud.tencent.com/developer/article/2668083', note: '明确把「OFFSET 越大越慢、加索引也没用」作为核心考点，并给出游标分页、延迟关联、范围分页三种方案' },
      { title: '常见 SQL 优化手段总结', url: 'https://github.com/Chewji9875/JavaGuide/raw/refs/heads/main/docs/high-performance/sql-optimization.md', note: '深度分页优化被列为独立小节，给出范围查询/子查询/延迟关联/覆盖索引四种方案与适用场景对比' }
    ],
    refs: [
      { title: 'MySQL 8.4 Reference Manual - LIMIT Query Optimization', url: 'https://dev.mysql.com/doc/refman/8.4/en/limit-optimization.html', supports: 'LIMIT 与 ORDER BY 组合时找到前 row_count 行就停止排序（注意不含 offset）；排序字段有重复值时返回顺序不确定，可加唯一列使排序确定；SQL_CALC_FOUND_ROWS 会阻止提前终止' },
      { title: 'MySQL 8.4 Reference Manual - ORDER BY Optimization', url: 'https://dev.mysql.com/doc/refman/8.4/en/order-by-optimization.html', supports: '无法用索引满足排序时执行 filesort；结果集过大时使用临时文件与 merge passes；形如 ORDER BY 非索引列 LIMIT N 的查询适合纯内存 filesort' }
    ]
  },
  {
    id: 'mysql-index-design',
    title: '索引是不是越多越好？怎么判断一个字段该不该建索引？',
    category: '数据库',
    date: '2026-12-02',
    time: '13:37',
    read: 6,
    hot: false,
    tags: ['MySQL', '索引设计', '选择性', '冗余索引'],
    summary: '判断标准是「这个索引能不能以足够小的代价换来足够多的查询收益」。选择性、查询频次、写入代价三者一起算，别只看其中一条。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>不是越多越好。</strong>每个索引都是一棵独立的 B+ 树：占磁盘、占 buffer pool、每次 INSERT/UPDATE/DELETE 都要维护。索引堆多了，写入会明显变慢，优化器选错索引的概率也会上升。</p><p><strong>该建索引的四个信号：</strong></p><ul><li>字段经常出现在 <code>WHERE</code> 的等值或范围条件里。</li><li>字段经常用于 <code>ORDER BY</code> / <code>GROUP BY</code>，建了就能免掉 filesort 或临时表。</li><li>字段是 JOIN 的关联列，且两边类型、字符集一致。</li><li>需要唯一性约束（唯一索引顺便提供了索引能力）。</li></ul><p><strong>不该建或要慎建的四个信号：</strong></p><ul><li>选择性极低：性别、状态、是否删除这类只有几个值的列，单独建索引基本没用。</li><li>更新极其频繁：每次更新都要维护索引页。</li><li>表很小：官方明确说小表上索引不重要。</li><li>已经有更左前缀的联合索引能覆盖它。</li></ul>' },
      { h: '展开：选择性、联合索引顺序、冗余判断', html: '<p><strong>选择性怎么算。</strong>选择性的本质是「这个条件能过滤掉多少行」，常用近似算法是 <code>count(distinct col) / count(*)</code>。等于 1 说明每行都不同（像主键），过滤能力最强；接近 0 说明大量重复，过滤能力弱。</p><p>官方在讲索引使用时给了判断原则：多个索引可选时，MySQL 通常选「能找到最少行数」的那个，也就是<strong>最有选择性的索引</strong>。这条原则同样适用于联合索引内部的列顺序——等值条件下，选择性高的列放前面能让定位区间更窄。</p><p>获取选择性不必自己扫表，<code>SHOW INDEX FROM t</code> 里的 <code>Cardinality</code> 列就是优化器 estimated 的不同值个数。注意它是估算，表数据变化大时会失真，必要时 <code>ANALYZE TABLE</code> 刷新。</p><p><strong>联合索引的列顺序，三条规则按优先级。</strong></p><ol><li><strong>等值列在前，范围列在后。</strong>范围列（<code>&gt;</code>、<code>&lt;</code>、<code>BETWEEN</code>、<code>IN</code>、左模糊）一旦出现，它后面的列就无法再用于定位。</li><li><strong>等值列内部，选择性高的在前。</strong>这不是绝对的——如果两列的选择性差距不大，把「最常单独查询的那一列」放最前面收益更大，因为它能单独被最左前缀命中。</li><li><strong>排序/分组列尽量跟上。</strong><code>WHERE user_id=? ORDER BY created_at DESC</code>，建 <code>(user_id, created_at)</code> 就同时解决了过滤和排序。</li></ol><p><strong>冗余索引怎么识别。</strong>有 <code>(a, b)</code> 时，单独的 <code>(a)</code> 在功能上是冗余的——<code>(a, b)</code> 的最左前缀就是 <code>(a)</code>，能覆盖 <code>(a)</code> 的所有查询。但要注意一个反面的细节：<strong><code>(a, b)</code> 比 <code>(a)</code> 占空间更大</strong>，如果只查 a 的请求占绝大多数、且对内存敏感，单列索引反而可能更划算。所以「冗余」是功能层面的判断，要不要删还得看成本和访问模式。</p><p><strong>前缀索引的取舍。</strong>官方说某些数据类型可以只索引列的前缀（比如只索引前 20 个字符）。好处是索引小、写入快；代价是<strong>无法用于覆盖索引</strong>（拿不到完整值），也<strong>无法用于排序</strong>——官方在 <code>ORDER BY</code> 优化页明确说只索引了列前缀时无法完整解析排序顺序，仍然要 filesort。</p>' },
      { h: '场景与取舍', html: '<p><strong>低选择性列的真正用法。</strong>「状态」这种列单独建索引确实没意义，但如果它和其他列组合，价值就出来了：<code>(status, created_at)</code> 上查「待处理且最近创建的任务」，status 过滤掉 90%、created_at 提供顺序，一次索引扫描搞定。所以不是「低选择性不能建索引」，而是「不要单独建」。</p><p><strong>索引和 buffer pool 的关系。</strong>索引页也要占内存。索引过多会把真正热的数据页挤出 buffer pool，导致物理读上升。这是「索引越多越慢」最隐蔽的一条路径——从 EXPLAIN 上看不出来，得看 <code>Innodb_buffer_pool_reads</code> 这类指标。</p><p><strong>主键设计。</strong>官方明确说主键短对二级索引有利，因为二级索引的每条记录都复制一份主键。所以：能用 <code>BIGINT</code> 不用长字符串，能用自增不用随机 UUID（自增还能避免随机插入导致的页分裂）。分库分表场景才需要分布式 ID，那时要在「短」和「全局唯一有序」之间取舍。</p><p><strong>什么时候该删索引。</strong>长期没被用到的索引纯属负担。可以从 <code>performance_schema</code> 的索引使用统计里找从来没被读过的索引，或者用 <code>sys.schema_unused_indexes</code> 视图。删之前务必确认没有隐性依赖（比如某个低频但关键的报表查询）。</p><p>取舍的总结一句话：<strong>索引是「用写放大和空间换读性能」的交易，每个索引都要能说清它为哪几个查询服务。</strong></p>' },
      { h: '高频追问', html: '<ul><li><strong>区分度低就绝对不能建索引吗？</strong>单独建基本没意义，但作为联合索引的一部分可以很有价值——尤其是配合排序列。</li><li><strong>一个表最多能建多少索引？</strong>联合索引官方说最多 16 列。索引数量没有绝对上限，但实际超过五六个就该审视设计，写入会明显受影响。</li><li><strong>多个单列索引和联合索引选哪个？</strong>官方说两个单列索引时优化器会尝试 index merge，或者选最有选择性的那个。但 index merge 不如联合索引稳定高效，查询模式固定时优先联合索引。</li><li><strong>为什么 JOIN 的两边类型要一致？</strong>官方明确：类型不一致、字符集不一致（比如 <code>utf8mb4</code> 对 <code>latin1</code>）都会让索引失效。这也是「隐式转换导致索引失效」的根源。</li><li><strong>字符串字段建索引有什么讲究？</strong>长字符串用前缀索引省空间，代价是不能覆盖索引、不能用于排序；如果这个字段还要参与唯一约束，前缀索引就不可靠了。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>说「索引越多查询越快」。</strong>忽略写放大、空间和 buffer pool 挤占。</li><li><strong>只看选择性不看看查询频次。</strong>选择性完美但一年查一次的索引不值得建；选择性一般但每秒查一千次的值得优化。</li><li><strong>给「性别」「是否删除」单独建索引。</strong>这是最经典的错误示范。</li><li><strong>认为有 <code>(a,b)</code> 就一定该删 <code>(a)</code>。</strong>功能上冗余，但空间和访问模式可能让它更划算，要具体算。</li><li><strong>用 <code>Cardinality</code> 当精确值。</strong>它是估算，会有偏差。</li><li><strong>忽略字符集和类型一致性。</strong>JOIN 两侧类型或字符集不一致时，索引直接失效，建了也白建。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MySQL 面试通关指南：30 个高频问题深度解析', url: 'https://cloud.baidu.com/article/5702601', note: '把「只为高频查询的 20% 字段建索引」「索引维护成本」写成原则，说明考察点在权衡而非罗列' },
      { title: 'MySQL 常见面试题汇总', url: 'https://devpress.csdn.net/v1/article/detail/158837483', note: '索引优化原则里列出最左前缀、覆盖索引、前缀索引、避免在索引列上计算等条目' }
    ],
    refs: [
      { title: 'MySQL 8.4 Reference Manual - How MySQL Uses Indexes', url: 'https://dev.mysql.com/doc/refman/8.4/en/mysql-indexes.html', supports: '多个索引可选时优先选能找到最少行的（最有选择性的）；小表或需访问大部分行的查询索引不重要；JOIN 两边类型与字符集需一致否则用不上索引；覆盖索引' },
      { title: 'MySQL 8.4 Reference Manual - Multiple-Column Indexes', url: 'https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html', supports: '联合索引最多 16 列；某些数据类型可只索引列前缀；只有两个单列索引时优化器尝试 index merge 或选最有选择性的索引' },
      { title: 'MySQL 8.4 Reference Manual - Clustered and Secondary Indexes', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html', supports: '主键长会让二级索引占用更多空间，短主键更有利' },
      { title: 'MySQL 8.4 Reference Manual - ORDER BY Optimization', url: 'https://dev.mysql.com/doc/refman/8.4/en/order-by-optimization.html', supports: '只索引列前缀时索引无法完整解析排序顺序，仍需 filesort' }
    ]
  },
  {
    id: 'springmvc-execution-flow',
    title: 'SpringMVC 的执行流程是怎样的？',
    category: 'Spring',
    date: '2026-12-02',
    time: '14:20',
    read: 6,
    hot: true,
    tags: ['SpringMVC', 'DispatcherServlet', 'HandlerMapping', 'HandlerAdapter'],
    summary: '一句话：DispatcherServlet 收请求，HandlerMapping 找方法，HandlerAdapter 执行，返回值要么交给 ViewResolver 渲染，要么由 HttpMessageConverter 直接写回响应体。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>一句话版本</strong>：一个中央 Servlet（DispatcherServlet）接住所有请求，把「该调用哪个方法」交给 HandlerMapping，把「怎么调用这个方法」交给 HandlerAdapter；执行完看返回什么——返回视图名就交给 ViewResolver 渲染，标了 <code>@ResponseBody</code> 就交给 HttpMessageConverter 直接写响应体。</p><p><strong>官方对它的定位</strong>是前端控制器模式。官方原文：Spring MVC 和其他 Web 框架一样，围绕 front controller 模式设计，「一个中央 Servlet 提供共享的请求处理算法，真正的工作由可配置的委托组件完成」。这句话是这道题的总纲，其他细节都是它的展开。</p><p><strong>六个步骤</strong>：</p><ul><li>请求进入 DispatcherServlet（它按 Servlet 规范映射，通常映射到 <code>/</code>）。</li><li>HandlerMapping 按 URL、请求方法、请求头匹配出 handler，连同拦截器列表封装成执行链。</li><li>拦截器 <code>preHandle</code> 依次执行，返回 false 可中断整个链路。</li><li>HandlerAdapter 真正调用：解析参数、执行方法、处理返回值。</li><li>返回视图名 → ViewResolver 解析成 View 并渲染；返回对象且标了 <code>@ResponseBody</code> → HttpMessageConverter 写响应体。</li><li><code>postHandle</code> 在渲染前、<code>afterCompletion</code> 在渲染后执行；抛异常则由 HandlerExceptionResolver 接管。</li></ul>' },
      { h: '展开：找方法和调方法为什么是两件事', html: '<p><strong>HandlerMapping 和 HandlerAdapter 必须分开，因为它们在回答两个不同的问题。</strong>前者回答「<code>GET /user/1</code> 该落到哪个方法」，后者回答「这个方法有一个 <code>@PathVariable</code> 参数、返回值要序列化成 JSON」这类调用细节。官方对 HandlerAdapter 的解释就一句：它的主要目的是「把 DispatcherServlet 从这些细节里屏蔽出来」。</p><p>官方列出的主要 HandlerMapping 实现有两个：<code>RequestMappingHandlerMapping</code>（支持 <code>@RequestMapping</code> 注解方法）和 <code>SimpleUrlHandlerMapping</code>（显式把 URI 模式注册到 handler）。日常写 Controller 时生效的是前者。</p><p><strong>参数解析和返回值处理都发生在 HandlerAdapter 里，不在 Controller 里。</strong>这就是为什么自定义参数类型要实现 <code>HandlerMethodArgumentResolver</code>、自定义返回处理要实现 <code>HandlerMethodReturnValueHandler</code>，而不是去改 DispatcherServlet。</p><p><strong>最关键的一个分叉：视图解析不是必经之路。</strong>官方对 ViewResolver 的定义是「把 handler 返回的、基于字符串的逻辑视图名，解析成真正用来渲染的 View」。反过来，标了 <code>@ResponseBody</code> 的方法返回的是数据，由 HttpMessageConverter 直接写进响应体，ViewResolver 完全不参与。前后端分离项目里，这整条视图链路是空转的。</p><p><strong>异常在哪一步被接住？</strong>官方说 <code>@ExceptionHandler</code> 在 Spring MVC 里的支持「构建在 DispatcherServlet 层的 HandlerExceptionResolver 机制之上」。异常不是 Controller 自己吞掉的，是分发过程捕获后交给解析器链处理。</p>' },
      { h: '场景与取舍', html: '<p><strong>纯 JSON 接口（现在的主流）</strong>：实际链路是「HandlerMapping → HandlerAdapter → HttpMessageConverter」，ViewResolver 只在返回错误页时才可能用到。理解这一点，才不会在排查「返回值怎么变成了视图名」时找错方向。</p><p><strong>传统服务端渲染</strong>：ViewResolver 是核心，逻辑视图名到 JSP/Thymeleaf 的映射、前缀后缀都在这一层配。这时 <code>postHandle</code> 是往页面塞公共数据的最后机会，因为它拿得到 ModelAndView。</p><p><strong>需要统一记录耗时、加响应头</strong>：放拦截器。但要注意官方对异步请求的提醒——异步处理时主线程可能直接退出而不渲染，<code>postHandle</code> 和 <code>afterCompletion</code> 不会在那一刻被调用，等异步结果回来重新 dispatch 时才走完整套回调。按「回调一定执行」来写资源清理，在异步接口上会漏。</p>' },
      { h: '高频追问', html: '<ul><li><strong>HandlerMapping 找到的 handler 是什么？</strong>注解开发下是 <code>HandlerMethod</code>，里面包着 Bean 实例和方法引用，不是 Controller 对象本身。这一点决定了拦截器里能不能拿到方法上的注解。</li><li><strong>preHandle 返回 false 后，afterCompletion 还执行吗？</strong>只有已经返回过 true 的那些拦截器会执行。官方原话是：只有本拦截器的 preHandle 成功执行并返回 true 时，afterCompletion 才会被调用。</li><li><strong>多个拦截器的执行顺序？</strong>preHandle 按注册顺序正序，postHandle 和 afterCompletion 逆序。官方明确说「第一个拦截器最后被调用」。</li><li><strong>过滤器在哪一步？</strong>在 DispatcherServlet 之前，属于 Servlet 容器层，不参与这条链路的组件调度。</li><li><strong>九大组件到底是哪九个？</strong>见易错点，这题答错的比答对的多。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>把「九大组件」当官方术语。</strong>官方参考文档的 special bean types 表格只列了 7 个：HandlerMapping、HandlerAdapter、HandlerExceptionResolver、ViewResolver、LocaleResolver、MultipartResolver、FlashMapManager。而 DispatcherServlet 源码的 initStrategies 初始化了 9 个，多出 ThemeResolver（主题解析）和 RequestToViewNameTranslator（视图名翻译）。所以「九大组件」是数源码数出来的，不是文档定义过的概念。能说清这个差别，比背九个名字更有分量。</li><li><strong>说 preHandle 在 HandlerMapping 之前。</strong>官方明确：preHandle 是在 HandlerMapping 已确定合适 handler 之后、HandlerAdapter 调用 handler 之前。</li><li><strong>说 @ResponseBody 之后还会经过 ViewResolver。</strong>不会，两条路在 HandlerAdapter 处理返回值时就分叉了。</li><li><strong>把 DispatcherServlet 当 Filter。</strong>它是 Servlet。混淆多半来自「前置处理」这个直觉，但规范归属完全不同。</li></ul>' }
    ],
    sourceHints: [
      { title: 'SpringMVC 高频面试题库（执行流程、九大组件、拦截器与过滤器）', url: 'https://blog.51cto.com/u_16213613/14651617', note: '确认这几道题在面经里成组出现，流程被拆成九步讲' },
      { title: '详细解析 SpringMVC 原理、架构与实战核心', url: 'https://gitcode.csdn.net/69bcfe8c0a2f6a37c598ebde.html', note: '常见追问包括 HandlerMapping 返回什么、HandlerAdapter 为什么存在' }
    ],
    refs: [
      { title: 'Spring Framework Reference - DispatcherServlet', url: 'https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet.html', supports: '前端控制器模式；中央 Servlet 提供共享算法，实际工作由可配置的委托组件完成' },
      { title: 'Spring Framework Reference - Special Bean Types', url: 'https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/special-bean-types.html', supports: '官方表格列 7 个特殊 Bean；HandlerAdapter 的目的是屏蔽调用细节；ViewResolver 把逻辑视图名解析成 View' },
      { title: 'HandlerInterceptor Javadoc', url: 'https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/web/servlet/HandlerInterceptor.html', supports: 'preHandle 在 HandlerMapping 之后、HandlerAdapter 之前；postHandle 在渲染前；afterCompletion 在渲染后且仅当 preHandle 返回 true' }
    ]
  },
  {
    id: 'springmvc-interceptor-vs-filter',
    title: '拦截器 Interceptor 和过滤器 Filter 有什么区别？执行顺序怎样？',
    category: 'Spring',
    date: '2026-12-02',
    time: '14:16',
    read: 6,
    hot: true,
    tags: ['SpringMVC', 'Interceptor', 'Filter', 'Servlet'],
    summary: 'Filter 属于 Servlet 规范、跑在 DispatcherServlet 之前、能替换 request/response；Interceptor 属于 Spring MVC、能拿到 handler 和容器里的 Bean、只能拦 Controller。顺序是 Filter → DispatcherServlet → Interceptor。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>三个维度就能说清</strong>：</p><ul><li><strong>归属</strong>：Filter 是 Servlet 规范的东西，配在 web.xml、<code>@WebFilter</code> 或注册成 Bean；Interceptor 是 Spring MVC 的，注册在 Spring 容器里，实现 <code>HandlerInterceptor</code>。</li><li><strong>位置</strong>：请求先过 Filter 链，才到 DispatcherServlet，再进 Interceptor 链，最后到 Controller。</li><li><strong>能力</strong>：Filter 更强，官方原话是「Filter 更强大，例如它允许替换向下传递的 request 和 response 对象」；Interceptor 只能做「预处理 + 阻止 handler 执行 + 后处理」。</li></ul><p><strong>一句话取舍</strong>：跟请求报文本身打交道（编码、压缩、跨域、缓存请求体）用 Filter；跟「哪个 Controller 方法」打交道（登录态、权限、方法级日志、耗时统计）用 Interceptor。</p>' },
      { h: '展开：官方怎么描述两者的能力边界', html: '<p>官方 javadoc 里有一段几乎可以直接背的对比：<code>HandlerInterceptor</code> 和 Servlet Filter 基本相似，但相比之下它「只允许自定义预处理（并可以选择阻止 handler 本身执行）和自定义后处理」；而「Filter 更强大，例如它允许交换向下传递链条的 request 和 response 对象」。</p><p><strong>能否替换 request 对象，是两者最本质的差别。</strong>因为 request 的 body 只能读一次，凡是想「读一遍 body 再让后面继续读」的需求——签名校验、审计日志、防重放——都必须在 Filter 里包装一个可重复读的 request 传下去。Interceptor 的 preHandle 虽然跑在参数解析之前，但一旦在里把流读出来，后面 HandlerAdapter 解析 <code>@RequestBody</code> 时就是空的——所以同样躲不掉包装 request 这一步。</p><p><strong>完整执行顺序</strong>（按请求进入的方向）：</p><pre><code>Filter.doFilter 前半段\n  → DispatcherServlet\n    → Interceptor.preHandle（正序）\n      → Controller 方法\n    → Interceptor.postHandle（逆序，视图渲染前）\n    → 视图渲染\n    → Interceptor.afterCompletion（逆序，渲染后）\n  → Filter.doFilter 后半段（响应回来）</code></pre><p>三个回调的时机官方写得很死：preHandle 在 HandlerMapping 确定 handler 之后、HandlerAdapter 调用 handler 之前；postHandle 在 handler 实际执行之后、DispatcherServlet 渲染视图之前；afterCompletion 在请求处理完成、也就是视图渲染之后，「无论 handler 执行结果如何都会调用，因此可以做资源清理」——但有个前提：<strong>只有本拦截器的 preHandle 返回过 true 才会调用</strong>。</p>' },
      { h: '场景与取舍', html: '<p><strong>该用 Filter 的</strong>：字符编码、CORS 响应头、GZIP 压缩、XSS 过滤、请求体缓存（签名/审计）、全站流量统计。这些的共同点是「不需要知道业务方法是谁」，而且往往要覆盖静态资源。</p><p><strong>该用 Interceptor 的</strong>：登录态校验、接口级权限、Controller 层耗时日志、给 Model 塞公共数据。它的优势是能拿到 <code>HandlerMethod</code>，可以读方法上的自定义注解——这是 AOP 之外的另一种「按注解生效」的实现方式。</p><p><strong>但官方明确不建议拿 Interceptor 当安全边界。</strong>原文说拦截器「并不适合作为安全层，因为它可能与注解式 Controller 的路径匹配产生不一致」，并建议用 Spring Security 或等价的、集成在 Servlet filter 链里、尽可能早执行的方式。这句话很值得在面试里说出来：很多项目用拦截器做权限，一旦出现路径匹配差异（比如后缀、编码、双斜杠）就会绕过。</p>' },
      { h: '高频追问', html: '<ul><li><strong>Filter 能不能注入 Spring Bean？</strong>在 Spring Boot 里注册成 Bean 的 Filter 可以。官方 Filters 页明确：Spring Boot 应用里可以把 Filter 声明为 Bean，由 Boot 完成配置。所以「Filter 不能注入 Bean」是老答案。</li><li><strong>多个 Filter 和多个 Interceptor 的顺序？</strong>Filter 按注册顺序（<code>@Order</code> 或 FilterRegistrationBean 的顺序），先进后出；Interceptor 的 preHandle 正序、另两个逆序。</li><li><strong>拦截器能拿到方法上的注解吗？</strong>能，<code>preHandle</code> 的第三个参数就是 handler，注解开发下是 <code>HandlerMethod</code>，可以取到 Method 和 Bean。</li><li><strong>preHandle 里已经能改响应了吗？</strong>能写，但一旦响应提交（committed）后续就改不动了，所以中断请求要么直接写响应，要么抛异常交给异常解析器。</li><li><strong>为什么拦截器里读不到请求体？</strong>Servlet 规范下 body 是流，只能读一次；参数解析器先读了，后面再读就是空。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>说 Filter 不能注入 Bean。</strong>这是 Spring 接管 Servlet 组件之前的结论。现在 Filter 注册为 Bean 就能注入。</li><li><strong>把 afterCompletion 说成一定执行。</strong>它只对 preHandle 返回过 true 的拦截器执行，异常路径也是同理。</li><li><strong>说 Interceptor 能拦所有请求。</strong>它只拦经过 DispatcherServlet 并被 HandlerMapping 匹配到的请求；静态资源是否被拦取决于资源处理器怎么配。</li><li><strong>拿 Interceptor 当权限边界。</strong>官方明确不推荐，理由是路径匹配不一致的风险。</li><li><strong>把 AOP 和 Interceptor 混为一谈。</strong>AOP 切的是 Bean 方法调用，Interceptor 切的是 HTTP 请求处理链，前者不依赖 Web 环境。</li></ul>' }
    ],
    sourceHints: [
      { title: 'SpringMVC 的拦截器和过滤器有什么区别？执行顺序？', url: 'https://community.sslcode.com.cn/6940b6d496fa167eeece2039.html', note: '确认这题的标准追问是「所属规范、拦截范围、能否注入 Bean、执行顺序」四项' },
      { title: '在 Spring 中，拦截器和过滤器有什么区别？（面试鸭）', url: 'https://www.mianshiya.com/history/1816854451159490562/question/1907425766060380162', note: '高频追问包括多拦截器时 preHandle 正序、postHandle 与 afterCompletion 逆序' }
    ],
    refs: [
      { title: 'HandlerInterceptor Javadoc', url: 'https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/web/servlet/HandlerInterceptor.html', supports: 'Filter 更强大、可替换 request/response；拦截器只做预处理与后处理；不建议作为安全层；filter 配在 web.xml、interceptor 配在 application context' },
      { title: 'Spring Framework Reference - Filters', url: 'https://docs.spring.io/spring-framework/reference/web/webmvc/filters.html', supports: 'Filter 属于 Servlet API；Spring Boot 中可声明为 Bean 由 Boot 配置；提供 OncePerRequestFilter 等基类' }
    ]
  },
  {
    id: 'springmvc-requestbody-principle',
    title: '@RequestBody 和 @ResponseBody 的原理是什么？',
    category: 'Spring',
    date: '2026-12-02',
    time: '14:12',
    read: 6,
    hot: true,
    tags: ['SpringMVC', 'RequestBody', 'HttpMessageConverter', 'JSON'],
    summary: '@RequestBody 把请求体交给 HttpMessageConverter 反序列化成对象，选哪个 converter 由 Content-Type 决定；@ResponseBody 反过来，按返回类型和 Accept 选 converter 写回。表单不要用它，请求体只能读一次。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>官方原话</strong>：可以用 <code>@RequestBody</code> 注解让请求体「通过 HttpMessageConverter 被读取并反序列化成对象」。</p><p><strong>入参侧链路</strong>：参数解析器识别到这个注解 → 拿请求的 <code>Content-Type</code> 和参数类型，遍历所有 HttpMessageConverter 找第一个 <code>canRead</code> 返回 true 的 → 调 <code>read</code> 从输入流反序列化 → 再做数据校验和类型转换。</p><p><strong>出参侧链路</strong>：标了 <code>@ResponseBody</code>（或类上是 <code>@RestController</code>）→ 按返回类型和 <code>Accept</code> 找 <code>canWrite</code> 为 true 的 converter → <code>write</code> 到响应体 → <strong>不经过 ViewResolver</strong>。</p><p><strong>两个硬约束</strong>：必须有 <code>Content-Type</code> 才能匹配 converter；请求体是流，只能读一次。</p>' },
      { h: '展开：converter 是怎么被选中的', html: '<p>HttpMessageConverter 的官方定义是「在 HTTP 请求和响应之间做转换的策略接口」。它的方法签名本身就说明了选择机制：</p><ul><li><code>canRead(Class, MediaType)</code>：这个类能不能按这个媒体类型读，媒体类型通常就是 <code>Content-Type</code>。</li><li><code>read(Class, HttpInputMessage)</code>：从输入消息读成对象，转换失败抛 <code>HttpMessageNotReadableException</code>。</li><li><code>canWrite(Class, MediaType)</code>：能不能按这个媒体类型写，媒体类型通常就是 <code>Accept</code>。</li><li><code>write(T, MediaType, HttpOutputMessage)</code>：写到输出消息，失败抛 <code>HttpMessageNotWritableException</code>。</li></ul><p><strong>所以它不是「按注解选」，是「按类型 + 媒体类型选」。</strong>同一段 <code>@RequestBody User user</code>，请求 <code>Content-Type: application/json</code> 走 Jackson，<code>application/xml</code> 走 JAXB——注解没变，converter 变了。官方 javadoc 的已知实现类里就能看到 Jackson 的 JSON/XML/YAML/CBOR 各一套。</p><p><strong>失败路径</strong>：找不到能读的 converter 会抛 <code>HttpMediaTypeNotSupportedException</code>（对应 415）；请求体不是合法 JSON 会抛 <code>HttpMessageNotReadableException</code>（对应 400）；返回时找不到能写的 converter 抛 <code>HttpMediaTypeNotAcceptableException</code>（对应 406）。415 和 406 是排查这类问题最常见的两个码。</p><p><strong>校验也挂在这条链上</strong>：官方说明，<code>@RequestBody</code> 可以和 <code>@Valid</code> 或 <code>@Validated</code> 一起用，校验失败默认抛 <code>MethodArgumentNotValidException</code>，最终变成 400。</p>' },
      { h: '场景与取舍', html: '<p><strong>表单为什么不能用 @RequestBody？</strong>这是官方专门写了一句的地方：表单数据应该用 <code>@RequestParam</code> 读，不要用 <code>@RequestBody</code>，因为「在 Servlet API 中，访问请求参数会导致请求体被解析，而它不能被再次读取」。一句话解释：容器为了给你 <code>getParameter</code>，已经把流读完了。</p><p><strong>要在 Filter 或拦截器里读 body 做签名/审计</strong>：必须在 Filter 里包装一个可重复读的 request（如 <code>ContentCachingRequestWrapper</code>），把包装后的对象传下去。直接在拦截器里读，Controller 就再也拿不到参数了。</p><p><strong>想统一日期格式或换序列化器</strong>：官方给的正路是实现 <code>WebMvcConfigurer</code> 的 <code>configureMessageConverters</code>，用定制过 ObjectMapper 的 Jackson converter 替换默认的。不要在每个 DTO 字段上堆 <code>@JsonFormat</code>，那是把全局约定散落到各处。</p><p><strong>文件上传</strong>：走 multipart，用 <code>MultipartFile</code> 接，不是 <code>@RequestBody</code>。multipart 的解析由 MultipartResolver 负责，属于另一条链路。</p>' },
      { h: '高频追问', html: '<ul><li><strong>@RequestBody 和 @RequestParam 的区别？</strong>前者读请求体、靠 converter 反序列化、通常接对象；后者读 query string 或表单参数、靠类型转换、通常接简单类型。</li><li><strong>一个方法能同时用两者吗？</strong>能。query 参数用 <code>@RequestParam</code>，body 用 <code>@RequestBody</code>，两者来源不同不冲突。</li><li><strong>@ResponseBody 返回 String 为什么没被当成视图名？</strong>因为有了这个注解，返回值交给 converter 而不是 ViewResolver；<code>StringHttpMessageConverter</code> 会把它原样写进响应体。</li><li><strong>415 怎么排查？</strong>先看请求的 <code>Content-Type</code> 和接口消费的类型是否一致，再看有没有引入对应的 converter（比如没引 Jackson 却发 JSON）。</li><li><strong>converter 的顺序有影响吗？</strong>有，按注册顺序取第一个匹配的。自定义 converter 放太前会抢掉默认实现。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>把 @RequestBody 理解成「绑定参数」那么简单。</strong>它背后是一整套「类型 + 媒体类型 → converter」的选择机制，答不出这层就只是背了注解作用。</li><li><strong>以为请求体可以重复读。</strong>Servlet 规范下 body 是流，读一次就到底；要重复读只能包装。</li><li><strong>用 @RequestBody 接 <code>application/x-www-form-urlencoded</code>。</strong>官方明确说不可靠，应该用 <code>@RequestParam</code>。</li><li><strong>说 @ResponseBody 仍会经过视图解析。</strong>两条路在返回值处理阶段就分叉了。</li><li><strong>说「@RequestBody 默认用 Fastjson」。</strong>用哪个取决于 classpath 上有哪些 converter 以及注册顺序，不是注解决定的。</li></ul>' }
    ],
    sourceHints: [
      { title: 'SpringMVC 面试题总结（HttpMessageConverter、全局异常、跨域）', url: 'https://blog.csdn.net/2401_85900754/article/details/151838383', note: '确认「HttpMessageConverter 是什么、如何自定义」是标准追问' },
      { title: 'SpringMVC 精品面试题（@ResponseBody 作用、@PathVariable 与 @RequestParam）', url: 'https://developer.aliyun.com/article/1162992', note: '常见问法是「@ResponseBody 的作用」，以及返回值如何被转成 JSON' }
    ],
    refs: [
      { title: 'Spring Framework Reference - @RequestBody', url: 'https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html', supports: '请求体通过 HttpMessageConverter 读取并反序列化；表单应使用 @RequestParam，因为访问请求参数会导致 body 被解析且无法再读；校验失败抛 MethodArgumentNotValidException 并返回 400' },
      { title: 'HttpMessageConverter Javadoc', url: 'https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/http/converter/HttpMessageConverter.html', supports: 'canRead/canWrite 按类与 MediaType 判断；read 抛 HttpMessageNotReadableException；write 抛 HttpMessageNotWritableException；媒体类型分别对应 Content-Type 与 Accept' },
      { title: 'Spring Framework Reference - Message Converters', url: 'https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-config/message-converters.html', supports: '通过 configureMessageConverters 定制 Jackson 的 JSON/XML converter 来替换默认实现' }
    ]
  },
  {
    id: 'springmvc-controller-threadsafe',
    title: 'Controller 是单例的吗？线程安全问题怎么解决？',
    category: 'Spring',
    date: '2026-12-02',
    time: '14:08',
    read: 5,
    hot: false,
    tags: ['SpringMVC', 'Controller', '单例', 'ThreadLocal'],
    summary: 'Controller 默认是单例 Bean，但这本身不是问题；出问题的是成员变量。解法是无状态、局部变量、ThreadLocal（必须 remove）或 request 作用域，不要用 synchronized。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>是单例。</strong>官方写得很直接：singleton 是 Spring 的默认作用域。而且 Spring 的 singleton 和 GoF 单例不是一回事——官方特别说明，Spring 的 singleton 是「每个容器、每个 bean 定义一个实例」，不是每个 ClassLoader 一个。</p><p><strong>但单例不等于线程不安全。</strong>Servlet 容器本来就用线程池并发处理请求，所有请求共享同一个 Controller 实例。只要这个实例没有可变状态，就天然安全。</p><p><strong>危险的只有三种写法</strong>：成员变量被赋值后读取、把非线程安全对象（如 <code>SimpleDateFormat</code>）放成成员、在成员上做累加。</p><p><strong>解法优先级</strong>：改成无状态（用局部变量）→ 确实要跨方法传递就用 ThreadLocal 并在 finally 里 remove → 再不行才考虑 request 作用域。<code>@Scope("prototype")</code> 一般不必要，<code>synchronized</code> 是错的解法。</p>' },
      { h: '展开：为什么单例不是原罪', html: '<p>官方在讲作用域时给了一条通用规则：「原则上，有状态的 bean 用 prototype，无状态的 bean 用 singleton」。Controller 属于后者的典型——它只负责把请求参数转给 Service，本身不保存任何与某次请求绑定的数据，所以单例是合理设计，不是妥协。</p><p><strong>出问题的典型代码长这样</strong>：把请求参数赋给成员变量，再在另一个方法里读。两个请求交错执行时，A 的值会被 B 覆盖。这类 bug 的特点是「本地测不出来、压测才复现、日志里看着像是数据串了」。</p><p><strong>ThreadLocal 为什么能解决，又为什么必须 remove</strong>：ThreadLocal 给每个线程一份独立副本，所以并发请求互不干扰。但 JDK 文档明确说，只要线程还活着且 ThreadLocal 实例可访问，线程就会持有它那份副本的引用。Web 应用的线程来自线程池，线程不会销毁，如果不 remove，值就一直挂在线程上——既泄漏内存，也会让下一个复用该线程的请求读到上一个请求的脏数据。</p><p><strong>request 作用域是怎么做到的</strong>：官方说明，把短生命周期作用域的 bean 注入到长生命周期的 bean 里时，注入的其实是一个 AOP 代理，代理在每次方法调用时去当前请求里取真正的目标对象。所以 Controller 里注入一个 request 作用域的 Bean 是安全的，但每次调用都多一层代理开销。</p>' },
      { h: '场景与取舍', html: '<p><strong>用户上下文（当前登录人、租户 ID）</strong>：这是 ThreadLocal 最正当的用法。在拦截器 preHandle 里 set，在 afterCompletion 里 remove，Service 层直接取。关键是 remove 必须写在 finally 或 afterCompletion 里，不能只写在正常返回路径上。</p><p><strong>分页参数、导出任务这类「一次请求内多方法共享」的数据</strong>：优先改成方法参数显式传递。ThreadLocal 是隐式依赖，用多了会让调用链难以追踪，也让单元测试变麻烦。</p><p><strong>确实需要每请求一个实例</strong>：用 <code>@Scope("prototype")</code> 或 request 作用域。代价是每次请求创建对象、依赖注入也要重做，收益通常抵不过成本——绝大多数情况把状态挪到方法内就够了。</p><p><strong>为什么 synchronized 是错的</strong>：它锁住整个方法，等于把并发的请求串行化，QPS 直接掉到单线程水平。而且真正的问题是有共享可变状态，加锁只是掩盖设计问题。</p>' },
      { h: '高频追问', html: '<ul><li><strong>Spring 的单例和设计模式里的单例有什么区别？</strong>GoF 单例是每个 ClassLoader 一个；Spring 是每个 IoC 容器、每个 bean 定义一个。同一个类在不同容器里可以有各自实例。</li><li><strong>单例 Bean 里注入 prototype Bean 会怎样？</strong>只在创建单例时注入一次，之后拿到的永远是同一个 prototype 实例。要每次取新的，用 <code>ObjectProvider</code> 或 <code>@Lookup</code>。</li><li><strong>Controller 里 @Autowired 的 Service 也是单例，安全吗？</strong>安全，前提同样是 Service 无状态。真正要小心的是 Service 里藏了成员级的可变对象。</li><li><strong>拦截器是单例吗？</strong>是。所以拦截器里也不能放请求级状态，这正好解释了为什么用户上下文要用 ThreadLocal 而不是成员变量。</li><li><strong>@Scope("prototype") 能彻底解决吗？</strong>能解决实例共享，但请求参数仍然要靠方法参数或 ThreadLocal 传递，只是把问题挪了个位置。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>「单例一定线程不安全」。</strong>错。不共享可变状态就没有竞态，Spring 官方也是按「无状态用单例」来建议的。</li><li><strong>「加 synchronized 就安全了」。</strong>牺牲吞吐换正确性，而且锁不住跨实例的共享资源。</li><li><strong>ThreadLocal 用完不 remove。</strong>线程池复用线程，值会跟着线程活到进程结束，既泄漏又串数据。</li><li><strong>以为每个请求会新建一个 Controller。</strong>默认不会，除非显式改成 prototype 或 request 作用域。</li><li><strong>把成员变量当缓存用。</strong>看着像优化，实际是把请求数据留在了共享对象上。</li></ul>' }
    ],
    sourceHints: [
      { title: 'SpringMVC 面试题总结（Controller 单例与线程安全）', url: 'https://blog.csdn.net/2401_85900754/article/details/151838383', note: '标准问法就是「Controller 是单例的，会不会有线程安全问题，怎么避免」' },
      { title: 'SpringMVC 面试题（控制器单例、ThreadLocal 解决）', url: 'https://www.bjpowernode.com/springmst/springmvc.html', note: '常见答法是「不能写可变状态量，需要时用 ThreadLocal 为每个线程生成副本」' }
    ],
    refs: [
      { title: 'Spring Framework Reference - Bean Scopes', url: 'https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html', supports: 'singleton 是默认作用域；Spring 的 singleton 是 per-container per-bean，与 GoF 单例不同；有状态用 prototype、无状态用 singleton；短作用域 bean 注入时使用 AOP 代理' },
      { title: 'Java SE - ThreadLocal Javadoc', url: 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html', supports: '只要线程存活且 ThreadLocal 实例可访问，线程就持有其副本的引用，因此线程池场景必须清理' }
    ]
  },
  {
    id: 'mybatis-placeholder-injection',
    title: '#{} 和 ${} 有什么区别？为什么能防 SQL 注入？',
    category: 'MyBatis',
    date: '2026-12-02',
    time: '14:04',
    read: 5,
    hot: true,
    tags: ['MyBatis', 'SQL注入', '占位符', '预编译'],
    summary: '#{} 让 MyBatis 生成 PreparedStatement 占位符、值走参数绑定，不参与 SQL 文本解析；${} 直接把字符串拼进 SQL、不做任何转义。所以值一律用 #{}，只有表名列名这类结构才用 ${}，且必须白名单。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>官方原文就是最好的答案</strong>：</p><ul><li><code>#{}</code> 会让 MyBatis「生成 PreparedStatement 属性，并把这些值安全地设置到 PreparedStatement 的参数上（例如 ?）」。官方还加了一句评价：更安全、更快，几乎总是首选。</li><li><code>${}</code> 则是「被直接替换」，官方明确说「MyBatis 不会修改或转义这个字符串」。</li></ul><p><strong>本质差别不是「转义与否」，而是「值还是 SQL 文本」。</strong><code>#{}</code> 让值走 <code>setXxx</code> 进数据库，值永远是数据；<code>${}</code> 把值拼进 SQL 字符串，值就成了 SQL 语法的一部分，能改变语义。</p><p><strong>使用规则</strong>：业务值一律 <code>#{}</code>；只有表名、列名、排序方向这类「元数据」才用 <code>${}</code>，并且必须在代码里做白名单映射。</p>' },
      { h: '展开：注入是怎么发生的', html: '<p><strong>官方对 <code>${}</code> 的安全警告写得很重</strong>：用这种方式把用户输入原样送进语句是不安全的，「这会导致潜在的 SQL 注入攻击，因此你应当禁止这些字段接受用户输入，或者始终自己做转义和检查」。</p><p>为什么拼进去就能改语义，看两个例子就清楚了：</p><pre><code>-- 接口：select * from user order by ${column}\n-- 传入 column = id\nselect * from user order by id\n\n-- 传入 column = id; drop table user --\nselect * from user order by id; drop table user --</code></pre><p>而 <code>#{}</code> 最终是 <code>order by ?</code> 加一个绑定参数，参数里无论放什么，都只是一个值。</p><p><strong>反过来有个特别容易踩的坑：<code>ORDER BY #{column}</code> 是无效的。</strong>因为它会变成 <code>ORDER BY ?</code>，数据库把问号当成一个常量表达式，排序按常量走，等于没排序（有的数据库直接当成未知列报错）。这不是 MyBatis 的限制，是 SQL 语义决定的：<strong>列名属于语法结构，不能参数化</strong>。同类还有表名、<code>ASC/DESC</code> 方向。</p><p><strong>Like 查询也不要图省事写 <code>%${kw}%</code></strong>：正确写法是 <code>CONCAT(\'%\', #{kw}, \'%\')</code> 或先用 <code>&lt;bind&gt;</code> 拼好再绑定，值仍然走参数。</p>' },
      { h: '场景与取舍', html: '<p><strong>分表场景</strong>：表名必须动态，只能用 <code>${tableName}</code>。安全做法是把表名收敛成服务端枚举——前端传业务类型，后端映射到固定的几个表名，绝不允许原样透传。</p><p><strong>动态排序</strong>：前端传 <code>sortField</code>，后端用白名单 Map 映射成真实列名，映射不到就用默认值。这样即使前端被篡改也只能落到已知列上。</p><p><strong>批量 IN 查询</strong>：用 <code>&lt;foreach&gt;</code> 配 <code>#{}</code>，展开成多个占位符。不要用 <code>${}</code> 拼逗号串，那等于把注入面重新打开。</p><p><strong>性能上 <code>#{}</code> 也更好</strong>：官方原文说它「更安全、更快」。快的原因是同一条 SQL 模板可以被数据库复用执行计划，而 <code>${}</code> 每次拼出的文本都不同，等于每条都是新语句。</p>' },
      { h: '高频追问', html: '<ul><li><strong>预编译发生在哪一层？</strong>MyBatis 生成带 <code>?</code> 的 PreparedStatement，参数通过 ParameterHandler 用 TypeHandler 设进去；真正的语句解析和执行计划发生在数据库服务端。</li><li><strong>什么时候必须写 jdbcType？</strong>官方在参数章节提示：所有可空列在 JDBC 层都需要类型信息，传 <code>null</code> 时如果推不出类型，就要显式指定 <code>jdbcType</code>，否则某些驱动会报错。</li><li><strong>配置文件里的 <code>${}</code> 是一回事吗？</strong>不是。配置里的 <code>${driver}</code> 这类是属性占位符替换，在解析配置阶段完成，和映射 SQL 里的文本替换是两个场景，安全性含义也不同。</li><li><strong>用了 <code>${}</code> 还有救吗？</strong>只能靠输入校验和白名单，没有「转义一下就好」的通用方案——因为要防的是结构被改写，不是字符被闭合。</li><li><strong><code>#{}</code> 里能写表达式吗？</strong>能写 <code>#{property,javaType=int,jdbcType=NUMERIC}</code> 这类类型声明，但不是任意表达式。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>说「<code>#{}</code> 会转义字符串」。</strong>官方没说转义，说的是生成 PreparedStatement 参数并安全设置。它根本不让值进入 SQL 文本，谈不上转义。</li><li><strong>说「ORDER BY 用 <code>#{}</code> 也行」。</strong>会变成按常量排序，等于没排。</li><li><strong>说「表名可以用 <code>#{}</code>」。</strong>不行，表名是结构，只能 <code>${}</code> 加白名单。</li><li><strong>Like 写成 <code>%${kw}%</code>。</strong>典型的「只想着能跑通」，把注入面留着。</li><li><strong>把 <code>${}</code> 当成「性能更好」。</strong>正好相反，它破坏语句复用。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MyBatis 常见面试题总结（JavaGuide）', url: 'https://www.javaguide.cn/system-design/framework/mybatis/mybatis-interview.html', note: '确认这是 MyBatis 第一高频题，标准追问是「为什么能防注入、什么时候必须用 ${}」' },
      { title: 'MyBatis 技术深度解析：高频面试问题全攻略', url: 'https://cloud.baidu.com/article/5716206', note: '面经普遍把「用 ${} 时必须白名单校验」作为加分点' }
    ],
    refs: [
      { title: 'MyBatis 3 - Mapper XML Files: Parameters / String Substitution', url: 'https://mybatis.org/mybatis-3/sqlmap-xml.html', supports: '#{} 生成 PreparedStatement 属性并安全设置参数；${} 被直接替换且不做修改或转义；官方警告这会导致 SQL 注入，应禁止用户输入或自行转义检查' },
      { title: 'OWASP - SQL Injection Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html', supports: '参数化查询让输入始终作为数据而非 SQL 代码；字符串拼接会把输入变成语句结构的一部分，是注入的根因' }
    ]
  },
  {
    id: 'mybatis-mapper-proxy',
    title: 'Mapper 接口没有实现类，为什么能跑？',
    category: 'MyBatis',
    date: '2026-12-02',
    time: '14:00',
    read: 6,
    hot: true,
    tags: ['MyBatis', '动态代理', 'MapperProxy', '源码'],
    summary: 'getMapper 返回的是 JDK 动态代理对象：MapperProxyFactory 用 Proxy.newProxyInstance 生成，invoke 时按「接口全限定名 + 方法名」找到 MappedStatement，再交给 SqlSession 执行。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>因为拿到手的根本不是你的接口实例，而是一个 JDK 动态代理对象。</strong></p><p>官方对 Mapper 接口的要求只有一句：「Mapper 接口不需要实现任何接口，也不需要继承任何类。只要方法签名能唯一对应到一条映射语句即可。」</p><p><strong>源码三步</strong>：</p><ul><li><code>MapperProxyFactory.newInstance(sqlSession)</code> 创建 <code>MapperProxy</code>，然后调用 <code>Proxy.newProxyInstance(接口类加载器, new Class[]{ 接口 }, mapperProxy)</code> 生成代理对象。</li><li>调用接口方法时进入 <code>MapperProxy.invoke</code>，它先放过 <code>Object</code> 声明的方法（<code>toString</code>、<code>equals</code>），其余交给缓存好的 invoker。</li><li>最终走到 <code>MapperMethod.execute(sqlSession, args)</code>，按 SQL 命令类型分发到 <code>selectOne</code>、<code>selectList</code>、<code>insert</code> 等方法。</li></ul><p><strong>方法名就是寻址依据</strong>：Statement ID 由「接口全限定名 + 方法名」拼成，所以 XML 的 namespace 必须等于接口全名、语句 id 必须等于方法名。</p>' },
      { h: '展开：为什么必须是接口', html: '<p><strong>这是 JDK 动态代理的硬约束，不是 MyBatis 的偏好。</strong><code>java.lang.reflect.Proxy</code> 只能为接口生成代理类——生成的类会 <code>implements</code> 你给的接口，把方法调用转发给 InvocationHandler。类做不到这一点（Java 单继承，代理类没法同时继承你的类和 Proxy 的机制），所以 Mapper 必须是接口。</p><p>这也解释了一个常见疑问：<strong>为什么 Mapper 方法不能重载。</strong>因为寻址用的是「接口全名 + 方法名」，不含参数类型。两个同名方法会映射到同一个 Statement ID，XML 里也不允许同一 namespace 下有两个相同 id。官方对接口继承的说明也提到，层级里不能出现相同方法签名。</p><p><strong>代理对象是无状态的。</strong>它只持有 <code>SqlSession</code> 引用、接口 Class 和一个方法级缓存（<code>methodCache</code>，ConcurrentHashMap）。所以「Mapper 是单例 Bean，会不会线程不安全」这个担心其实放错了位置——真正有状态的是 SqlSession，而 Spring 通过 SqlSessionTemplate 的代理，为每次调用取当前事务绑定的那个会话。</p><p><strong>默认方法（default method）也能跑</strong>，走的是 <code>DefaultMethodInvoker</code>，用 MethodHandle 绑定到代理对象上执行，不经过 SQL。</p>' },
      { h: '场景与取舍', html: '<p><strong>注解还是 XML</strong>：注解把 SQL 写在方法上，简单查询一眼能看到；XML 适合动态 SQL 和长语句，也便于 DBA 审。两者可以混用，但同一方法不要两边都写，否则启动时容易报重复映射。</p><p><strong>多参数怎么传</strong>：三个及以上参数建议一律加 <code>@Param</code> 起名，别依赖 <code>arg0/param1</code> 这种默认名——一旦编译时没保留参数名，SQL 里的引用就会失效，而且这种错误只在运行时暴露。</p><p><strong>想给所有 Mapper 方法加统一行为</strong>（比如多租户条件、SQL 打印）：不要去改代理，用插件拦 Executor 或 StatementHandler。代理这一层是框架内部实现，改它等于和框架版本绑死。</p><p><strong>和 Spring 集成时</strong>，Mapper 由 MapperScannerConfigurer 扫描后注册成 FactoryBean，注入到 Service 里的是代理对象；所以你在 Service 里 <code>@Autowired</code> 到的就是那个 JDK 代理。</p>' },
      { h: '高频追问', html: '<ul><li><strong>Mapper 代理什么时候创建？</strong>调用 <code>getMapper</code> 时创建；Spring 场景下是 MapperFactoryBean 在初始化时创建并缓存。</li><li><strong>同一个 Mapper 调两次 getMapper，是同一个对象吗？</strong>不是，每次生成新的代理实例，但它们共享同一个 <code>MapperProxyFactory</code> 的方法缓存。</li><li><strong>Mapper 能继承别的接口吗？</strong>能，官方允许，只要层级里没有相同方法签名，且 XML 的 namespace 对应到正确的接口。</li><li><strong>没有 XML 只有注解，还能拿到 MappedStatement 吗？</strong>能，注解在启动时也会被解析成 MappedStatement，代理寻址方式完全一样。</li><li><strong>为什么调用 <code>toString()</code> 不会报「找不到语句」？</strong>因为 <code>invoke</code> 里先判断了方法声明类是不是 <code>Object</code>，是就直接反射调用。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>说 MyBatis 用 CGLIB 生成 Mapper 代理。</strong>是 JDK 动态代理，源码里就是 <code>Proxy.newProxyInstance</code>。CGLIB/Javassist 是延迟加载用的代理，两件不同的事，特别容易混。</li><li><strong>说 namespace 可以随便写。</strong>它要和接口全限定名一致，否则 getMapper 找不到语句。</li><li><strong>以为每次方法调用都新建 SqlSession。</strong>代理只管转发，会话的创建与复用由 SqlSessionTemplate 或调用方控制。</li><li><strong>把「Mapper 是接口」当成规范要求。</strong>真正的因果是 JDK 代理只能代理接口，规范是被技术选型倒推出来的。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MyBatis 常见面试题总结（Mapper 代理、执行流程）', url: 'https://www.javaguide.cn/system-design/framework/mybatis/mybatis-interview.html', note: '标准问法是「Mapper 接口没有实现类为什么能用」，追问常到「方法能不能重载」' },
      { title: 'MyBatis：从 Mapper 代理、执行流程到缓存和插件的系统梳理', url: 'https://junly.top/posts/20250205', note: '面经把「接口名 + 方法名找到 MappedStatement」作为核心链路' }
    ],
    refs: [
      { title: 'MyBatis 3 - Java API', url: 'https://mybatis.org/mybatis-3/java-api.html', supports: 'Mapper 接口不需要实现任何接口或继承任何类，只要方法签名能唯一标识对应语句即可；通过 getMapper 获取实例' },
      { title: 'mybatis-3 源码 - MapperProxyFactory', url: 'https://github.com/mybatis/mybatis-3/blob/master/src/main/java/org/apache/ibatis/binding/MapperProxyFactory.java', supports: 'newInstance 中调用 Proxy.newProxyInstance(接口类加载器, new Class[]{接口}, mapperProxy)，即 JDK 动态代理' },
      { title: 'mybatis-3 源码 - MapperProxy', url: 'https://github.com/mybatis/mybatis-3/blob/master/src/main/java/org/apache/ibatis/binding/MapperProxy.java', supports: 'invoke 先放过 Object 声明的方法，其余走 cachedInvoker，最终执行 mapperMethod.execute(sqlSession, args)；default 方法走 DefaultMethodInvoker' }
    ]
  },
  {
    id: 'mybatis-cache-levels',
    title: 'MyBatis 一级缓存和二级缓存的区别？为什么二级缓存容易脏？',
    category: 'MyBatis',
    date: '2026-12-02',
    time: '13:58',
    read: 6,
    hot: true,
    tags: ['MyBatis', '一级缓存', '二级缓存', 'SqlSession'],
    summary: '一级缓存是 SqlSession 级、默认就开、写操作或提交即失效；二级缓存是 namespace 级、要 <cache/> 才开、默认 LRU 存 1024 个引用。二级缓存只在提交时才写、且只清自己 namespace，跨表更新就会脏。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>四个维度对比</strong>：</p><ul><li><strong>作用域</strong>：一级缓存是 SqlSession 级（本地会话缓存），二级缓存绑定 namespace。</li><li><strong>开关</strong>：一级缓存默认就开，官方原话是「默认只启用本地会话缓存，它只用于在一个会话期间缓存数据」；二级缓存要在映射文件里加一行 <code>&lt;cache/&gt;</code>。</li><li><strong>默认策略</strong>：二级缓存默认 LRU 淘汰、存 1024 个引用、没有刷新间隔、读写模式（返回副本）。</li><li><strong>失效</strong>：insert/update/delete 默认 <code>flushCache=true</code>，会把本地缓存和二级缓存一起刷掉；select 默认 <code>flushCache=false</code>。</li></ul><p><strong>一句话结论</strong>：一级缓存是「同一会话内避免重复查」，二级缓存是「跨会话共享」，但后者在多表、多 namespace 的场景下很容易脏，多数项目干脆关掉换 Redis。</p>' },
      { h: '展开：两者的边界和失效条件', html: '<p><strong>一级缓存的可调项是 localCacheScope</strong>，官方默认值 <code>SESSION</code>，意思是「会话期间执行的所有查询都会被缓存」。设成 <code>STATEMENT</code> 后，本地会话只用于语句执行，「同一个 SqlSession 的两次不同调用之间不共享任何数据」——等于关掉一级缓存。这个配置在排查「两个相同查询为什么返回不同结果」时很有用。</p><p><strong>一级缓存在什么情况下失效</strong>：执行了任意 insert/update/delete（默认 flushCache=true）、手动 <code>clearCache()</code>、会话关闭、换了另一个 SqlSession。官方对 flushCache 的默认值写得很清楚：select 是 false，insert/update/delete 是 true。</p><p><strong>二级缓存是事务性的</strong>，这条官方专门用 NOTE 标了出来：它「在 SqlSession 以 commit 结束、或以 rollback 结束但没有执行 flushCache=true 的写操作时」才更新。<strong>所以不提交事务，二级缓存根本不会写进去</strong>——很多人以为查完就有缓存，其实是提交后才有的。</p><p><strong>开启后的默认行为</strong>官方列了五条：该 namespace 下所有 select 结果被缓存；所有写操作刷缓存；LRU 淘汰；不按时间刷新；存 1024 个引用；读写模式，取出的对象是副本、调用方可以安全修改。</p>' },
      { h: '场景与取舍', html: '<p><strong>一级缓存真正生效的场景</strong>：同一个事务里反复查同一份字典数据。在 Spring 下要注意，SqlSessionTemplate 会把 SqlSession 绑定到当前事务，所以事务内共享、跨请求不共享——离开事务谈「一级缓存提升性能」基本是空话。</p><p><strong>二级缓存适合的数据</strong>：几乎不变的字典表、且只被本 namespace 写。这时候缓存收益明确，脏数据风险可控。</p><p><strong>二级缓存为什么容易脏</strong>：它按 namespace 绑定，只清自己的缓存。如果 A 表的 Mapper 里 join 了 B 表，而 B 表被另一个 Mapper 更新，A 的缓存不会被清，读到的是旧 join 结果。官方也提醒，如果不走 XML 而是 Java API，伴生接口里的语句默认不受这个缓存约束，需要 <code>@CacheNamespaceRef</code> 指过去。</p><p><strong>替代方案</strong>：把缓存上移到 Redis。多实例部署时二级缓存是进程内的，各节点互不可见，集群下一致性更难保证；而 Redis 至少是单一数据源。</p>' },
      { h: '高频追问', html: '<ul><li><strong>一级缓存能跨请求吗？</strong>不能，它绑在 SqlSession 上。Web 应用每个请求一个会话，所以跨请求一定不共享。</li><li><strong>二级缓存能跨服务共享吗？</strong>不能，它是进程内的。多实例部署时各节点各存一份。</li><li><strong>怎么只让某条 select 不进缓存？</strong>在该语句上设 <code>useCache=false</code>；官方默认 select 是 <code>useCache=true</code>。</li><li><strong>二级缓存为什么要求对象可序列化？</strong>因为默认的读写缓存通过序列化返回副本，官方原文是「读写缓存会通过序列化返回缓存对象的副本」。注意这是默认模式下的实现需要，不是说文档规定了「必须实现 Serializable」。</li><li><strong>多个 namespace 想共用一份缓存怎么办？</strong>用 <code>&lt;cache-ref namespace="..."/&gt;</code> 引用另一个 namespace 的缓存配置与实例。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>「一级缓存默认关闭」。</strong>反了，默认只开一级缓存，二级才要手动开。</li><li><strong>「二级缓存默认开启」。</strong>要加 <code>&lt;cache/&gt;</code> 才生效。</li><li><strong>「二级缓存要求实体必须实现 Serializable」当成官方规定。</strong>官方文档只描述了读写缓存「通过序列化返回副本」这一行为，没有这样的硬性条款。答成「默认读写模式下需要可序列化」才准确。</li><li><strong>忽略「提交才写二级缓存」。</strong>只读不提交，缓存里什么都没有。</li><li><strong>以为一级缓存在 Spring 里能跨请求复用。</strong>跨请求换了会话，缓存自然没了。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MyBatis 常见面试题总结（一级/二级缓存）', url: 'https://www.javaguide.cn/system-design/framework/mybatis/mybatis-interview.html', note: '标准追问是「一级缓存什么时候失效」「二级缓存为什么会脏读」' },
      { title: '精选 MyBatis 面试题（缓存作用域与 PerpetualCache）', url: 'https://developer.cloud.tencent.com/article/1973674', note: '面经普遍把「一级 Session、二级 Namespace」作为答案骨架' }
    ],
    refs: [
      { title: 'MyBatis 3 - Mapper XML Files: cache', url: 'https://mybatis.org/mybatis-3/sqlmap-xml.html', supports: '默认只启用本地会话缓存；<cache/> 开启二级缓存并绑定 namespace；默认 LRU、1024 个引用、无刷新间隔、读写模式通过序列化返回副本；二级缓存是事务性的，在 commit 或 rollback 时更新' },
      { title: 'MyBatis 3 - Configuration: settings', url: 'https://mybatis.org/mybatis-3/configuration.html', supports: 'cacheEnabled 默认 true；localCacheScope 默认 SESSION，设为 STATEMENT 时同一 SqlSession 两次调用不共享数据' }
    ]
  },
  {
    id: 'mybatis-execution-flow',
    title: 'MyBatis 执行一条查询的完整流程是什么？',
    category: 'MyBatis',
    date: '2026-12-02',
    time: '13:56',
    read: 6,
    hot: false,
    tags: ['MyBatis', 'Executor', 'StatementHandler', '源码'],
    summary: '分启动期和运行期：启动期把 XML/注解解析成 Configuration 和 MappedStatement；运行期代理转发给 SqlSession，Executor 查完两级缓存后交给 StatementHandler，ParameterHandler 设参、ResultSetHandler 映射结果。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>分两段答，条理会很清楚。</strong></p><p><strong>启动期</strong>：读取全局配置建出 <code>Configuration</code> → 解析 Mapper XML 或注解，把 SQL、参数映射、结果映射注册成 <code>MappedStatement</code>、<code>SqlSource</code>、<code>ResultMap</code> → 用 <code>SqlSessionFactoryBuilder</code> 建出 <code>SqlSessionFactory</code>。</p><p><strong>运行期</strong>：调用 Mapper 方法 → <code>MapperProxy.invoke</code> → <code>MapperMethod.execute</code> 按命令类型分发 → <code>SqlSession.selectList</code> → <strong>Executor</strong>（外层是 CachingExecutor，先查二级缓存，再查一级缓存，未命中才访问数据库）→ <strong>StatementHandler</strong> 建 Statement、设参、执行 → <strong>ParameterHandler</strong> 把 <code>#{}</code> 的值设进去 → JDBC 执行 → <strong>ResultSetHandler</strong> 把结果集映射成对象。</p><p><strong>四个核心对象就是这条链的骨架</strong>，它们也正是 MyBatis 官方声明可被插件拦截的全部对象。</p>' },
      { h: '展开：每个环节各管什么', html: '<p><strong>官方唯一给出清单的地方是插件章节</strong>，它列出可拦截的四个对象和各自可拦截的方法：Executor（update、query、flushStatements、commit、rollback、getTransaction、close、isClosed）、ParameterHandler（getParameterObject、setParameters）、ResultSetHandler（handleResultSets、handleOutputParameters）、StatementHandler（prepare、parameterize、batch、update、query）。这份清单反过来就是执行链的权威索引。</p><p><strong>Executor 有三种，默认 SIMPLE。</strong>官方对三者的描述是：SIMPLE「不做任何特殊处理，每次执行语句都创建一个新的 PreparedStatement」；REUSE「复用 PreparedStatement」；BATCH「批量执行所有更新语句，并在中间出现 SELECT 时做必要的分界」。配置项 <code>defaultExecutorType</code> 的默认值就是 SIMPLE。</p><p><strong>二级缓存在哪一层？</strong>在 Executor 外面套了一层 CachingExecutor。所以「缓存判断」发生在真正建 Statement 之前，这也是为什么缓存命中时你根本看不到 SQL 日志。</p><p><strong>SqlSource 和 BoundSql 的关系</strong>：SqlSource 是解析后的 SQL 模板，执行时根据实参生成 <code>BoundSql</code>——里面才是最终的 SQL 文本和参数映射。动态 SQL 的 <code>&lt;if&gt;</code>、<code>&lt;foreach&gt;</code> 就是在生成 BoundSql 这一步生效的。</p>' },
      { h: '场景与取舍', html: '<p><strong>批量导入</strong>：用 BATCH 执行器或 <code>ExecutorType.BATCH</code> 开一批会话，把上千条 insert 攒起来提交。用 SIMPLE 一条条发，网络往返就是主要成本。注意 BATCH 下拿不到自增主键的实时结果，要等 <code>flushStatements</code> 之后。</p><p><strong>分页插件</strong>：拦 Executor 或 StatementHandler，在 SQL 执行前改写成带方言分页的语句，需要总数时再补一条 count。理解「改写发生在 StatementHandler 之前」这一点，才知道为什么插件改的 SQL 在日志里能看到。</p><p><strong>排查慢 SQL</strong>：先把日志级别开到能看到真实 SQL 和参数，再拿它去跑 EXPLAIN。MyBatis 的日志输出的是最终 BoundSql，带 <code>?</code> 和参数列表，比对着 Mapper XML 猜要可靠得多。</p><p><strong>连接从哪来</strong>：不是每条 SQL 新建连接。Executor 通过 Transaction 从 DataSource 取连接；Spring 集成后由 DataSourceUtils 把连接绑定到当前事务，同一个事务内复用同一条连接。</p>' },
      { h: '高频追问', html: '<ul><li><strong>BoundSql 是什么？</strong>SqlSource 结合实参生成的最终 SQL 载体，含 SQL 文本、参数映射和附加参数。</li><li><strong>插件能拦哪些方法？</strong>就是上面四类对象列出的那些方法，官方强调这些是底层类和方法，使用要谨慎。</li><li><strong>一级缓存在链路的哪一步？</strong>在 Executor 内部，命中就不往下走 StatementHandler。</li><li><strong>SqlSession 线程安全吗？</strong>官方文档反复强调用完必须关闭、推荐 try-with-resources。它持有连接和事务状态，不适合多线程共享；Spring 用 SqlSessionTemplate 的代理为每次调用取当前事务绑定的会话，避免共享同一个实例。</li><li><strong>ResultSetHandler 只做简单映射吗？</strong>不止，一对一、一对多关联、嵌套结果映射都在这一层组装。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>把 Executor 和 StatementHandler 的职责搞混。</strong>Executor 管「查不查缓存、走哪种执行策略」，StatementHandler 管「怎么建 Statement、怎么设参、怎么执行」。</li><li><strong>以为 Mapper 代理直接执行 SQL。</strong>代理只负责转发，真正的执行在 Executor 之后。</li><li><strong>以为每次查询新建连接。</strong>连接来自 DataSource 与事务绑定，频繁新建连接是配置问题不是框架行为。</li><li><strong>说「插件只能拦 Executor」。</strong>官方明确是四类对象。</li><li><strong>把动态 SQL 的解析说成在执行时逐字符拼接。</strong>它是解析成 SqlNode 树后，按实参生成 BoundSql。</li></ul>' }
    ],
    sourceHints: [
      { title: 'MyBatis 常见面试题总结（执行一条查询的完整流程）', url: 'https://www.javaguide.cn/system-design/framework/mybatis/mybatis-interview.html', note: '确认这题的标准答法是「启动期解析 + 运行期执行」两段式' },
      { title: '深入解析 MyBatis SQL 执行链路：从 Executor 到 ResultSetHandler', url: 'https://cloud.tencent.com/developer/article/2560572', note: '常见追问集中在四个核心对象各自职责与责任链关系' }
    ],
    refs: [
      { title: 'MyBatis 3 - Configuration: plugins / defaultExecutorType', url: 'https://mybatis.org/mybatis-3/configuration.html', supports: '可拦截 Executor、ParameterHandler、ResultSetHandler、StatementHandler 及其方法清单；defaultExecutorType 默认 SIMPLE' },
      { title: 'MyBatis 3 - Java API', url: 'https://mybatis.org/mybatis-3/java-api.html', supports: 'SqlSession 通过 SqlSessionFactory 创建、必须关闭并推荐 try-with-resources；ExecutorType 的 SIMPLE/REUSE/BATCH 三种语义' },
      { title: 'mybatis-3 源码 - MapperProxy / MapperMethod', url: 'https://github.com/mybatis/mybatis-3/blob/master/src/main/java/org/apache/ibatis/binding/MapperProxy.java', supports: 'invoke 最终调用 mapperMethod.execute(sqlSession, args)，即代理只做转发' }
    ]
  },
  {
    id: 'spring-ioc-di',
    title: 'IoC 和 DI 是什么关系？BeanFactory 和 ApplicationContext 有什么区别？',
    category: 'Spring',
    date: '2026-12-02',
    time: '19:05',
    read: 6,
    hot: true,
    tags: ['IoC', 'DI', 'BeanFactory', 'ApplicationContext'],
    summary: 'IoC 是原则、DI 是它的实现形式：对象只声明依赖，由容器在创建时注入。ApplicationContext 是 BeanFactory 的完全超集，多出生命周期管理、后置处理器自动注册、事件与国际化。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>先给一句能背的定义</strong>：依赖注入是「对象只通过<strong>构造参数、工厂方法参数、或构造完成后设置的属性</strong>来声明自己的依赖」，容器在创建这个 bean 时把依赖注入进去。官方紧接着的对比句是关键：这个过程「本质上是反转」——原来是 bean 自己直接 new、或用 Service Locator 去查依赖，现在这个控制权到了容器手里。</p><p><strong>IoC 和 DI 的关系</strong>：IoC 是原则，DI 是它的一种具体形式。官方原文是「Dependency injection (DI) is a specialized form of IoC」。也就是说 DI 不是 IoC 的同义词，而是子集——面试时把这两句分开讲，比笼统说「IoC 就是 DI」准确得多。</p><p><strong>两种容器一句话</strong>：BeanFactory 提供配置框架和基础能力（实例化 + 装配）；ApplicationContext 是它的子接口，也是它的<strong>完全超集</strong>，额外提供 AOP 集成、国际化、事件发布、Web 专用上下文。</p><p><strong>官方特性矩阵（最硬的答案）</strong>：</p><ul><li>Bean 实例化与装配：两者都有。</li><li>集成生命周期管理：仅 ApplicationContext。</li><li>自动注册 BeanPostProcessor：仅 ApplicationContext。</li><li>自动注册 BeanFactoryPostProcessor：仅 ApplicationContext。</li><li>MessageSource（国际化）：仅 ApplicationContext。</li><li>ApplicationEvent 事件发布：仅 ApplicationContext。</li></ul><p>官方结论也很直接：除非你需要完全控制 bean 的处理过程，否则用 ApplicationContext。</p>' },
      { h: '展开：为什么「后置处理器」这一行是分水岭', html: '<p>前四行里真正决定能力差异的是<strong>自动注册后置处理器</strong>。注解注入、<code>@Transactional</code>、AOP 代理，全都挂在这两个扩展点上：<code>BeanFactoryPostProcessor</code> 改 bean 定义，<code>BeanPostProcessor</code> 改 bean 实例。</p><p>官方对纯 <code>DefaultListableBeanFactory</code> 的描述很值得记：「这些后置处理器默认不会被发现和激活。这种情况会让人困惑，因为你的 bean 配置其实没有任何问题。」——所以「注解不生效」不一定是写错了，可能是容器层级选低了。要用就得手动 <code>addBeanPostProcessor</code>、手动调 <code>postProcessBeanFactory</code>。</p><p><strong>注入方式官方只承认两类</strong>：构造器注入、setter 注入。日常写的字段注入（<code>@Autowired</code> 标在字段上）是注解驱动的便利写法，底层由 <code>AutowiredAnnotationBeanPostProcessor</code> 反射直接写字段，不走 setter。官方的经验法则是「构造器用于强制依赖，setter 或配置方法用于可选依赖」，并且明确说 Spring 团队一般<strong>主张构造器注入</strong>：能做成不可变对象、强制依赖不会为 null、交给调用方时一定是完全初始化状态。</p><p>官方还补了一句反过来的提醒：<strong>构造参数过多是坏味道</strong>，说明这个类职责太多，应该重构而不是换注入方式。这句话很适合作答时的加分点。</p>' },
      { h: '场景与取舍', html: '<p><strong>业务代码一律构造器注入</strong>。单测可以直接 new、不用起容器；依赖写进签名，谁依赖太多一眼就能看出来；字段能加 <code>final</code>。代价是循环依赖解不了——这正是下一道「三级缓存」题的前提。</p><p><strong>可选依赖用 setter 或 ObjectProvider</strong>。官方说 setter 注入的主要用途就是「可以在类内赋予合理默认值的可选依赖」，另一个好处是支持后续重新配置（JMX 管理就是典型场景）。</p><p><strong>什么时候真的用 BeanFactory</strong>：写框架或中间件、需要极致控制 bean 处理过程、或者想延迟到首次 <code>getBean</code> 才初始化。普通业务代码用它是负优化——省下的启动时间会以「注解莫名不生效」的形式还回来。</p><p><strong>ApplicationContext 会不会启动就创建所有单例</strong>：默认会。源码里 <code>refresh()</code> 的收尾方法 <code>finishBeanFactoryInitialization</code> 最后一行就是 <code>beanFactory.preInstantiateSingletons()</code>，注释写着「实例化所有剩余的（非 lazy-init）单例」。所以「启动慢」和「单例提前创建」是一件事的两面，<code>@Lazy</code> 能推迟，但会换来首次调用的毛刺。</p>' },
      { h: '高频追问', html: '<ul><li><strong>IoC 到底「反转」了什么？</strong>反转的是依赖的<strong>获取方式</strong>：从「我来 new / 我去查」变成「你告诉我需要什么，我给你」。不是反转了调用方向，也不是反转了控制流。</li><li><strong>依赖注入和工厂模式有什么区别？</strong>工厂模式里你仍然要显式向工厂要对象，依赖关系还是调用方知道；DI 里调用方连工厂都不认识，只声明类型。</li><li><strong>BeanFactory 能不能用注解？</strong>能，但注解解析靠 <code>AutowiredAnnotationBeanPostProcessor</code>，得自己注册。能力不是没有，是默认不给你。</li><li><strong>@Autowired 和 @Resource 的区别？</strong>来源不同（Spring 自有 vs JSR-250），默认匹配策略不同（按类型 vs 按名称），装配失败的处理也不同。答到「来源 + 匹配策略」两层就够，别编细节。</li><li><strong>Spring Boot 里还能拿到 BeanFactory 吗？</strong>能，注入 <code>ApplicationContext</code> 或 <code>ConfigurableApplicationContext</code> 即可；但业务代码注入容器去 <code>getBean</code> 通常意味着设计出了问题，官方也建议用依赖注入而不是主动查找。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>把 IoC 说成「对象交给 Spring 创建」</strong>。漏了最关键的一半：依赖的<strong>查找与定位</strong>也反转到容器了。</li><li><strong>说 ApplicationContext 替代了 BeanFactory</strong>。它是子接口、是超集，不是替代品；底层仍然是 <code>DefaultListableBeanFactory</code> 在干活。</li><li><strong>说字段注入是推荐做法</strong>。官方主张构造器注入，字段注入只是写起来短。</li><li><strong>说 BeanFactory 不能做依赖注入</strong>。它能实例化和装配，缺的是后置处理器的自动注册这类企业级能力。</li><li><strong>把「单例默认预实例化」当成 BeanFactory 的行为</strong>。预实例化是 ApplicationContext 的 refresh 流程做的，纯 BeanFactory 是按需创建。</li></ul>' }
    ],
    sourceHints: [
      { title: '这些年背过的面试题——Spring 篇', url: 'https://new.qq.com/rain/a/20240112A0182800', note: '确认「IoC 是思想、DI 是落地方式」是主流答法，以及 IOC 容器初始化的 refresh 流程追问' },
      { title: 'Spring 框架 30 道高频面试题（含 IoC 与容器顶层接口）', url: 'https://gitcode.csdn.net/6a1047f510ee7a33f274709b.html', note: '常见追问是 BeanFactory 与 ApplicationContext 的差异，以及各自何时加载 Bean' }
    ],
    refs: [
      { title: 'Spring Framework - Introduction to the IoC Container and Beans', url: 'https://docs.spring.io/spring-framework/reference/core/beans/introduction.html', supports: 'DI 是 IoC 的一种专门形式；ApplicationContext 是 BeanFactory 的子接口并增加 AOP 集成、国际化、事件、Web 上下文；是完全超集' },
      { title: 'Spring Framework - The BeanFactory API', url: 'https://docs.spring.io/spring-framework/reference/core/beans/beanfactory.html', supports: 'BeanFactory 与 ApplicationContext 的六项特性矩阵；纯 DefaultListableBeanFactory 不自动发现后置处理器，会出现「配置没错但注解不生效」' },
      { title: 'Spring Framework - Dependency Injection（构造器 vs setter）', url: 'https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html', supports: '构造器用于强制依赖、setter 用于可选依赖；Spring 团队主张构造器注入；构造参数过多是坏味道' }
    ]
  },
  {
    id: 'spring-bean-lifecycle',
    title: 'Spring Bean 的生命周期有哪些阶段？',
    category: 'Spring',
    date: '2026-12-02',
    time: '19:00',
    read: 7,
    hot: true,
    tags: ['Bean生命周期', 'BeanPostProcessor', 'Aware', 'InitializingBean'],
    summary: '官方 javadoc 给了一份 14 步的有序清单：实例化 → 属性填充 → Aware 回调 → 前置处理 → 初始化 → 后置处理（AOP 代理在此生成）。销毁是三步，且 prototype 的销毁 Spring 不管。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>可背的粗粒度版本</strong>：实例化（构造）→ 属性填充（依赖注入）→ Aware 回调 → <code>BeanPostProcessor</code> 前置 → 初始化（<code>@PostConstruct</code> → <code>afterPropertiesSet</code> → init-method）→ <code>BeanPostProcessor</code> 后置（<strong>AOP 代理通常在这一步生成</strong>）→ 就绪可用 → 容器关闭时销毁（<code>@PreDestroy</code> → <code>destroy</code> → destroy-method）。</p><p><strong>细粒度版本有官方出处</strong>：<code>BeanFactory</code> 的 javadoc 直接列了「初始化方法及其标准顺序」共 14 步，其中前 10 步是 10 个 Aware 回调，后面依次是 <code>postProcessBeforeInitialization</code>、<code>afterPropertiesSet</code>、自定义 init-method、<code>postProcessAfterInitialization</code>。这比背「8 步」靠谱，因为不同博客的步数根本不一致。</p><p><strong>三个最容易错的点先说</strong>：初始化回调作用在<strong>原始对象</strong>上（此时 AOP 还没套上）；<code>@PostConstruct</code> 不在那 14 步的列表里，它由 <code>BeanPostProcessor</code> 调，所以排在 <code>afterPropertiesSet</code> 之前；prototype 的销毁回调 Spring 不负责。</p>' },
      { h: '展开：官方那 14 步到底长什么样', html: '<p>官方 javadoc 的原文顺序是：</p><pre><code>01. BeanNameAware.setBeanName\n02. BeanClassLoaderAware.setBeanClassLoader\n03. BeanFactoryAware.setBeanFactory\n04. EnvironmentAware.setEnvironment\n05. EmbeddedValueResolverAware.setEmbeddedValueResolver\n06. ResourceLoaderAware.setResourceLoader（仅应用上下文）\n07. ApplicationEventPublisherAware.setApplicationEventPublisher（仅应用上下文）\n08. MessageSourceAware.setMessageSource（仅应用上下文）\n09. ApplicationContextAware.setApplicationContext（仅应用上下文）\n10. ServletContextAware.setServletContext（仅 Web 上下文）\n11. BeanPostProcessor.postProcessBeforeInitialization\n12. InitializingBean.afterPropertiesSet\n13. 自定义 init-method\n14. BeanPostProcessor.postProcessAfterInitialization</code></pre><p><strong>为什么列表里没有 <code>@PostConstruct</code>？</strong>因为它是 JSR-250 注解，由 <code>CommonAnnotationBeanPostProcessor</code> 在 <code>postProcessBeforeInitialization</code> 里调用。官方在「组合生命周期机制」一节给出的顺序是：<code>@PostConstruct</code> → <code>afterPropertiesSet()</code> → 自定义 init 方法。把它插进上面的第 11 步内部，就对上了。</p><p><strong>初始化回调拿到的是原始对象</strong>。官方原文：“初始化回调是在原始 bean 引用上被调用的，也就是说此时 AOP 拦截器等还没有应用到该 bean 上。”所以不要在 <code>@PostConstruct</code> 里调自己的事务方法期待事务生效——这时拿到的还是裸对象。</p><p><strong>销毁顺序与初始化对称</strong>：<code>@PreDestroy</code> → <code>DisposableBean.destroy()</code> → 自定义 destroy-method。官方还提醒：如果多个机制配了同名方法，那个方法只执行一次。</p>' },
      { h: '场景与取舍', html: '<p><strong>校验配置、准备数据结构放 <code>@PostConstruct</code></strong>。但要注意官方的警告：<code>@PostConstruct</code> 和初始化方法都在<strong>容器创建单例的锁内</strong>执行，bean 要等方法返回才算「完全初始化并可以发布」；在里面做外部 bean 调用或远程调用，有初始化死锁风险。</p><p><strong>耗时初始化不要塞进 <code>@PostConstruct</code></strong>。官方给的两条正路：实现 <code>SmartInitializingSingleton.afterSingletonsInstantiated()</code>，或者监听 <code>ContextRefreshedEvent</code>——它们都在所有常规单例初始化之后、锁外执行。</p><p><strong>要包一层通用能力就写 <code>BeanPostProcessor</code></strong>。前置处理做校验、默认值；后置处理做代理包装。<strong>注意别在后置处理器里返回一个全新对象而漏掉代理链</strong>，那会让事务、缓存注解静默失效——这是自定义 BPP 最常见的线上事故。</p><p><strong>释放资源放 <code>@PreDestroy</code> 或 destroy-method</strong>：连接、线程池、文件句柄。非 Web 应用要记得 <code>registerShutdownHook()</code>，否则 JVM 直接退出时销毁回调根本不会被调用。</p>' },
      { h: '高频追问', html: '<ul><li><strong>BeanPostProcessor 和 BeanFactoryPostProcessor 的区别？</strong>前者处理 bean <strong>实例</strong>（初始化前后），后者处理 bean <strong>定义</strong>（<code>BeanDefinition</code>），执行时机更早，在单例实例化之前。</li><li><strong>AOP 代理是在哪一步生成的？</strong>通常在 <code>postProcessAfterInitialization</code>，由 <code>AbstractAutoProxyCreator</code> 这类后置处理器完成。所以「初始化回调里调本类方法没有事务」和这个是同一件事的两面。</li><li><strong>prototype 的销毁谁管？</strong>Spring 不管。官方明确：容器不管理 prototype 实例的完整生命周期，销毁回调不会被调用，客户端要自己清理昂贵资源。</li><li><strong>Aware 接口这么多，什么时候用？</strong>只有需要拿到容器基础设施时才用（比如要发布事件、要读环境变量）。业务代码应尽量不实现 Aware，因为那等于把代码绑到 Spring 上——官方对 <code>InitializingBean</code>、<code>DisposableBean</code> 也给了同样的建议：优先用注解。</li><li><strong>单例和容器的生命周期是什么关系？</strong>基本同生共死：容器启动时创建，容器关闭时销毁。这也是单例 Bean 里放可变成员变量会出线程安全问题的原因。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>背「7 步 / 8 步」并当成标准答案</strong>。官方 javadoc 是 14 步有序清单，粗粒度版本可以说，但被追问细节时要能落到具体回调。</li><li><strong>说 init-method 在 afterPropertiesSet 之前</strong>。官方顺序是 <code>@PostConstruct</code> → <code>afterPropertiesSet</code> → init-method。</li><li><strong>说 <code>@PostConstruct</code> 是 Spring 提供的</strong>。它是 JSR-250 / <code>jakarta.annotation</code>。JDK 11 之后这些注解不在 JDK 里，Spring Boot 3 用的是 jakarta 包名，少引依赖会直接编译不过。</li><li><strong>说销毁回调对所有作用域都生效</strong>。prototype 不生效，这是被问倒最多的一处。</li><li><strong>以为初始化方法里能用到 AOP 代理</strong>。官方写明回调作用在原始引用上，代理还没套上。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Spring 面试 18 问：从基础到进阶的深度解析', url: 'https://cloud.baidu.com/article/3815528', note: '确认 Bean 生命周期是高频开场题，常见追问是 Aware 回调与 BeanPostProcessor 的位置' },
      { title: 'Spring 框架 30 道高频面试题（Bean 生命周期 8 步版）', url: 'https://gitcode.csdn.net/6a1047f510ee7a33f274709b.html', note: '网上流传的「8 步」版本，用于对照官方 14 步清单，说明步数口径差异' }
    ],
    refs: [
      { title: 'Spring Framework - Customizing the Nature of a Bean（生命周期回调）', url: 'https://docs.spring.io/spring-framework/reference/core/beans/factory-nature.html', supports: '@PostConstruct → afterPropertiesSet → init-method 的官方顺序；初始化回调作用在原始 bean 引用上、AOP 尚未应用；@PostConstruct 在单例创建锁内执行，有初始化死锁风险' },
      { title: 'Spring Framework - BeanFactory javadoc（初始化方法标准顺序）', url: 'https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/beans/factory/BeanFactory.html', supports: '官方列出的 14 步有序初始化清单，含 10 个 Aware 回调与 postProcessBeforeInitialization/afterPropertiesSet/init-method/postProcessAfterInitialization' },
      { title: 'Spring Framework - Bean Scopes', url: 'https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html', supports: 'prototype 作用域下 Spring 不管理完整生命周期，销毁回调不会被调用，客户端需自行清理资源' }
    ]
  },
  {
    id: 'spring-circular-dependency',
    title: 'Spring 怎么解决循环依赖？为什么需要三级缓存？',
    category: 'Spring',
    date: '2026-12-02',
    time: '18:55',
    read: 8,
    hot: true,
    tags: ['循环依赖', '三级缓存', 'getEarlyBeanReference', 'AOP'],
    summary: '靠提前暴露「还没填属性的半成品」：实例化后把 ObjectFactory 放进三级缓存，别人要就调工厂拿早期引用。三级而不是二级，是为了只在真有循环时才提前生成代理，不破坏 Bean 生命周期。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>一句话</strong>：Spring 不等 A 完全初始化，先把「能造出 A 的工厂」暴露出去；B 需要 A 时调这个工厂拿到 A 的早期引用，B 就能先建完，A 再回头补完自己。</p><p><strong>三级缓存对应三个 Map</strong>（都在 <code>DefaultSingletonBeanRegistry</code> 里，字段名可以直接背）：</p><ul><li><code>singletonObjects</code>：成品，完全初始化好的单例。</li><li><code>earlySingletonObjects</code>：半成品，已经实例化、还没填完属性的早期引用。</li><li><code>singletonFactories</code>：<code>ObjectFactory</code> 工厂，调用它才产出早期引用。</li></ul><p><strong>查找顺序就是三级缓存的读顺序</strong>：先 <code>singletonObjects</code>，没有且该 bean 正在创建中，再查 <code>earlySingletonObjects</code>，还没有且允许早期引用，才去 <code>singletonFactories</code> 取工厂、调 <code>getObject()</code>，然后<strong>把工厂从三级删掉、结果放进二级</strong>。源码里这四步是连续的。</p><p><strong>为什么不是二级</strong>：只放原始对象解不了 AOP 场景（B 注入的会是裸对象）；直接放代理又要求所有 Bean 无条件提前代理，破坏生命周期。三级缓存用工厂把「要不要提前代理」推迟到真正发生循环的那一刻。</p>' },
      { h: '展开：从源码看这条链路', html: '<p><strong>第一步：实例化后立即暴露工厂。</strong><code>AbstractAutowireCapableBeanFactory.doCreateBean</code> 里，条件满足就注册工厂：</p><pre><code>boolean earlySingletonExposure = (mbd.isSingleton() &amp;&amp; this.allowCircularReferences &amp;&amp;\n        isSingletonCurrentlyInCreation(beanName));\nif (earlySingletonExposure) {\n    addSingletonFactory(beanName, () -> getEarlyBeanReference(beanName, mbd, bean));\n}\n// 然后才是 populateBean(...) 和 initializeBean(...)</code></pre><p>注意这个顺序：<strong>暴露发生在属性填充之前</strong>，否则依赖方根本来不及。三个条件缺一不可——单例、允许循环引用、确实正在创建中。</p><p><strong>第二步：工厂里做的是「可能提前代理」。</strong><code>getEarlyBeanReference</code> 会遍历所有 <code>SmartInstantiationAwareBeanPostProcessor</code>，把 bean 交给它们处理一遍。AOP 的 <code>AbstractAutoProxyCreator</code> 就实现了这个接口，所以需要代理时会在这里提前生成代理，不需要就原样返回。</p><p><strong>第三步：依赖方拿到早期引用。</strong><code>getSingleton(beanName, allowEarlyReference)</code> 按「一级 → 二级 → 三级」找，从三级取到结果后执行 <code>singletonFactories.remove(beanName)</code> 再 <code>earlySingletonObjects.put(beanName, singletonObject)</code>。这个「删三级、进二级」保证同一个 bean 的早期引用只被生产一次。</p><p><strong>为什么这样设计</strong>：如果把二级缓存直接放代理，就得在实例化后无条件给所有 Bean 生成代理——没有循环依赖的 Bean 也被迫提前代理，生命周期被打破。工厂是懒的：没有循环，它永远不会被调用。</p>' },
      { h: '场景与取舍', html: '<p><strong>能解决的</strong>：单例 + setter 注入或字段注入的循环依赖。这是绝大多数业务代码的形态。</p><p><strong>解决不了的</strong>：</p><ul><li><strong>构造器注入的循环依赖</strong>。要调构造器必须先有依赖对象，此时 bean 还没实例化，三级缓存里什么都没有，直接抛 <code>BeanCurrentlyInCreationException</code>。这不是 bug，是设计取舍——官方主张构造器注入，代价就是这种依赖图必须重构。</li><li><strong>prototype 作用域的循环依赖</strong>。没有单例缓存可用，每次都要新建，无限递归。</li><li><strong><code>@Async</code> 这类在初始化后才生成代理的场景</strong>。早期引用工厂能提前代理的是实现了 <code>SmartInstantiationAwareBeanPostProcessor</code> 的（AOP），<code>@Async</code> 的代理不在这一层，注入方可能拿到原始对象，表现为「异步注解在循环依赖里失效」。</li></ul><p><strong>Spring Boot 2.6 起默认直接禁止循环依赖</strong>。官方 <code>SpringApplication.setAllowCircularReferences</code> 的 javadoc 写明「Defaults to <code>false</code>」，since 2.6.0。也就是说 Boot 项目里出现循环依赖，启动就会失败并提示你设 <code>spring.main.allow-circular-references=true</code>。面试时能说出这一点，说明不是只背了老博客。</p>' },
      { h: '高频追问', html: '<ul><li><strong>二级缓存够不够？</strong>只为了「解开」循环，够；为了「不破坏生命周期」，不够。三级缓存的价值是<strong>延迟决策</strong>，不是多存一份数据。</li><li><strong>能不能删掉二级缓存，只留一、三级？</strong>会出问题：同一个半成品被两个 bean 依赖时，工厂会被调两次，可能产出两个不同的代理实例，单例语义被破坏。二级缓存正是用来缓存「第一次产出的早期引用」。</li><li><strong>为什么用工厂而不是直接放对象？</strong>因为放对象就意味着实例化后立刻确定「原对象还是代理」，而这个决定正常应该发生在初始化之后。</li><li><strong>@Lazy 是怎么解决的？</strong>给注入点塞一个延迟解析的代理，创建 A 时不需要真的拿到 B，循环在时序上被绕开了。它不修依赖图，只是推迟解析——依赖设计该改还得改。</li><li><strong>三级缓存会不会内存泄漏？</strong>不会堆积。bean 完成后会进入一级缓存，同时清理二、三级。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>说「三级缓存是为了解决 AOP」</strong>。准确说法是：二级缓存能解循环但会导致无条件提前代理，三级缓存用工厂把代理时机推迟。方向对，因果别倒置。</li><li><strong>说 Spring 能解决所有循环依赖</strong>。构造器注入、prototype、Boot 2.6+ 默认策略，三个反例都能当场打脸。</li><li><strong>把「提前暴露」说成「提前初始化」</strong>。暴露的是引用，属性还没填、初始化还没跑。</li><li><strong>忽略 <code>allowCircularReferences</code> 这个开关</strong>。默认值在核心框架是 true（字段初始化就是 <code>= true</code>），在 Spring Boot 是 false，两个语境别混。</li><li><strong>说循环依赖是「Spring 帮你兜底」所以不用管</strong>。它更像是容错机制，依赖成环本身是设计问题，能重构就重构。</li></ul>' }
    ],
    sourceHints: [
      { title: '面试鸭 - 为什么 Spring 循环依赖需要三级缓存，二级不够吗？', url: 'https://www.mianshiya.com/history/1809984013365784577/question/1780933295387734017', note: '确认这题的标准追问就是「二级够不够」「为什么存工厂」，并给出 getEarlyBeanReference 的分析角度' },
      { title: '卡码笔记 - Spring 循环依赖', url: 'https://notes.kamacoder.com/java/spring-circular-dependency.html', note: '常见答法是三级缓存 + 提前暴露，并追问构造器注入为何无解、prototype 为何不支持' }
    ],
    refs: [
      { title: 'spring-framework 源码 - DefaultSingletonBeanRegistry', url: 'https://github.com/spring-projects/spring-framework/blob/main/spring-beans/src/main/java/org/springframework/beans/factory/support/DefaultSingletonBeanRegistry.java', supports: 'singletonObjects / singletonFactories / earlySingletonObjects 三个字段；getSingleton 按一级→二级→三级查找，取到后删三级并放入二级' },
      { title: 'spring-framework 源码 - AbstractAutowireCapableBeanFactory', url: 'https://github.com/spring-projects/spring-framework/blob/main/spring-beans/src/main/java/org/springframework/beans/factory/support/AbstractAutowireCapableBeanFactory.java', supports: 'earlySingletonExposure 的三个条件；addSingletonFactory 在 populateBean 之前；getEarlyBeanReference 遍历 SmartInstantiationAwareBeanPostProcessor 决定是否提前代理' },
      { title: 'Spring Boot - SpringApplication#setAllowCircularReferences javadoc', url: 'https://github.com/spring-projects/spring-boot/blob/v3.5.6/spring-boot-project/spring-boot/src/main/java/org/springframework/boot/SpringApplication.java', supports: '「Defaults to false」，since 2.6.0：Spring Boot 2.6 起默认不再允许循环引用' }
    ]
  },
  {
    id: 'spring-aop-proxy',
    title: 'Spring AOP 的原理是什么？JDK 动态代理和 CGLIB 怎么选？',
    category: 'Spring',
    date: '2026-12-02',
    time: '18:50',
    read: 7,
    hot: true,
    tags: ['AOP', 'JDK动态代理', 'CGLIB', '切面'],
    summary: 'Spring AOP 是运行时代理：目标实现了接口用 JDK 动态代理，没实现接口用 CGLIB 生成子类。注意 Spring Boot 默认强制 CGLIB，所以「有接口就用 JDK」在 Boot 项目里不成立。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>一句话</strong>：Spring AOP 在运行时给目标对象套一层代理，把切面逻辑（通知）织进方法调用前后。代理有两种实现——JDK 动态代理（基于接口）和 CGLIB（生成子类）。</p><p><strong>官方对两个概念的定义</strong>：</p><ul><li><strong>连接点（Join point）</strong>：「程序执行过程中的一个点，比如方法的执行或异常的处理。在 Spring AOP 中，连接点<strong>总是代表一次方法执行</strong>。」</li><li><strong>织入（Weaving）</strong>：「把切面与其他应用类型或对象链接起来，创建被通知对象。可以在编译期、加载期或运行期完成。Spring AOP 与其他纯 Java AOP 框架一样，<strong>在运行期织入</strong>。」</li></ul><p><strong>代理怎么选（核心框架口径）</strong>：目标对象<strong>至少实现了一个接口</strong>就用 JDK 动态代理，代理它实现的所有接口；<strong>一个接口都没实现</strong>才用 CGLIB，生成目标类型的运行时子类。</p><p><strong>但 Spring Boot 改了默认值</strong>。官方文档原句：「默认情况下，Spring Boot 的自动配置把 Spring AOP 配置为使用 CGLib 代理。要改用 JDK 代理，把 <code>spring.aop.proxy-target-class</code> 设为 <code>false</code>。」所以面试时补一句「Boot 项目默认是 CGLIB」，比背「有接口就 JDK」准确。</p>' },
      { h: '展开：为什么只能拦方法，为什么有那些限制', html: '<p><strong>Spring AOP 不是 AspectJ</strong>。它的能力边界来自「代理」这个实现方式：代理只能拦截<strong>从外部进来的方法调用</strong>，所以连接点只能是方法执行，字段访问、构造器执行都拦不到。官方也直说「Spring AOP 是基于代理的」，并强调理解这句话的语义非常重要。</p><p><strong>四个限制都来自代理机制本身</strong>（官方 proxying 页逐条列了）：</p><ul><li><code>final</code> 类不能被代理——CGLIB 靠继承，不能被继承就没法生成子类。</li><li><code>final</code> 方法不能被增强——不能被重写就拦不住。</li><li><code>private</code> 方法不能被增强——同样不能被重写。</li><li>不可见的方法（比如跨包的包级私有方法）也不行——实际上等同于 private。</li></ul><p><strong>一个反直觉的官方细节</strong>：CGLIB 代理实例是通过 Objenesis 创建的，所以「被代理对象的构造器不会被调用两次」。如果 JVM 不允许绕过构造器，才会看到重复调用和对应的 debug 日志。</p><p><strong>自调用是代理方案的通病</strong>。官方原文：「一旦调用最终到达目标对象，它对自己发起的任何方法调用，比如 <code>this.bar()</code>，都是对着 <code>this</code> 引用而不是代理执行的。这意味着自调用不会让关联的通知有机会运行。」这既是 AOP 失效的原因，也是 <code>@Transactional</code> 自调用失效的原因——同一件事。</p>' },
      { h: '场景与取舍', html: '<p><strong>什么时候必须用 CGLIB</strong>：目标类没实现接口；或者你需要增强接口里<strong>没有声明</strong>的方法。Boot 默认选 CGLIB 就是为了省掉「注入时到底该用接口类型还是实现类型」的心智负担。</p><p><strong>什么时候值得切回 JDK 代理</strong>：依赖接口编程的代码库，代理对象只暴露接口方法反而是一种约束；另外 CGLIB 在 Java 模块化下有限制——官方提到在 module path 上无法为 <code>java.lang</code> 包的类生成 CGLIB 代理，需要 <code>--add-opens</code> 那种模块根本拿不到的启动参数。</p><p><strong>性能差异别当主要理由</strong>。CGLIB 首次生成字节码有额外开销，之后调用不慢；JDK 代理创建快。真正的选型依据是「要不要暴露实现类方法」和「有没有 final」。</p><p><strong>切面顺序要显式声明</strong>。多个切面作用于同一方法时用 <code>@Order</code> 或实现 <code>Ordered</code> 控制，否则执行顺序不可控——日志切面排到事务切面里面还是外面，结果不一样（事务提交后还能不能记到日志）。</p>' },
      { h: '高频追问', html: '<ul><li><strong>Spring AOP 和 AspectJ 的区别？</strong>Spring AOP 是运行时代理，只能拦方法、只能拦 Spring 管理的 bean；AspectJ 是编译期/加载期织入字节码，能拦构造器、字段，也不受自调用限制。官方也提到 AspectJ 的编译期和加载期织入「没有自调用问题」。</li><li><strong>自调用怎么解？</strong>官方给了三条路，按推荐度排序：重构让自调用不发生（最好）；注入自身引用、通过代理调用；<code>AopContext.currentProxy()</code>（官方明确说「高度不推荐」，还把代码绑死到 Spring AOP）。</li><li><strong>JDK 代理为什么必须基于接口？</strong>它生成的是实现了目标接口的动态类，本质是「同接口的另一个实现」，不是目标类的子类。</li><li><strong>代理对象的 <code>getClass()</code> 是什么？</strong>JDK 代理是 <code>com.sun.proxy.$ProxyN</code> 或 <code>jdk.proxy</code> 一类；CGLIB 是目标类的子类。调试时看到类名对不上，先想想是不是代理。</li><li><strong>为什么注入实现类会失败（JDK 代理下）？</strong>因为容器里放的是代理对象，它只实现了接口、并不是目标类的实例，按实现类类型注入会找不到 bean。这也是 Boot 默认 CGLIB 的现实原因之一。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>无脑答「有接口用 JDK，没接口用 CGLIB」</strong>。这是核心框架的默认策略，Spring Boot 默认是 <code>proxyTargetClass=true</code>，一律 CGLIB。分场景说才完整。</li><li><strong>说 Spring AOP 用字节码织入</strong>。它是运行时代理；字节码织入是 AspectJ 的路子。</li><li><strong>说 AOP 能拦字段访问和构造器</strong>。Spring AOP 的连接点只有方法执行。</li><li><strong>忽略 final 和 private 的限制</strong>。这两条是「注解不生效」类问题的常见根因。</li><li><strong>以为性能是选型主因</strong>。真实差距很小，接口暴露面和 final 限制才是决定因素。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Spring 面试 18 问：AOP 实现原理与关键组件', url: 'https://cloud.baidu.com/article/3815528', note: '确认标准答法是「有接口用 JDK 动态代理，否则 CGLIB」，并追问切点、通知、切面、织入的关系' },
      { title: '这些年背过的面试题——Spring 篇（AOP 动态代理）', url: 'https://new.qq.com/rain/a/20240112A0182800', note: '常见表述是「实现接口用 JDK Proxy，没有接口用 CGLIB 生成子类」，用于对照官方与 Boot 的默认差异' }
    ],
    refs: [
      { title: 'Spring Framework - AOP Concepts', url: 'https://docs.spring.io/spring-framework/reference/core/aop/introduction-defn.html', supports: 'aspect/join point/advice/pointcut/weaving 的官方定义；Spring AOP 的连接点总是方法执行；在运行期织入' },
      { title: 'Spring Framework - Proxying Mechanisms', url: 'https://docs.spring.io/spring-framework/reference/core/aop/proxying.html', supports: '实现了至少一个接口用 JDK 代理、否则用 CGLIB；final 类/final 方法/private 方法不可增强；CGLIB 用 Objenesis 创建、构造器不会调两次；自调用绕过通知；核心框架默认接口代理但 Spring Boot 可能默认类代理' },
      { title: 'Spring Boot - Aspect-Oriented Programming', url: 'https://docs.spring.io/spring-boot/reference/features/aop.html', supports: '「默认情况下 Spring Boot 的自动配置把 Spring AOP 配置为使用 CGLib 代理，要改用 JDK 代理需把 spring.aop.proxy-target-class 设为 false」' }
    ]
  },
  {
    id: 'spring-tx-propagation',
    title: 'Spring 事务的七种传播行为分别是什么？',
    category: 'Spring',
    date: '2026-12-02',
    time: '18:45',
    read: 7,
    hot: true,
    tags: ['事务传播', 'REQUIRED', 'REQUIRES_NEW', 'NESTED'],
    summary: '七个值回答的是同一个问题：当前已经有一个事务时，被调用的方法要加入、挂起、新建还是拒绝。默认 REQUIRED；日常真正要决策的只有 REQUIRED、REQUIRES_NEW、NESTED 三个。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>先给框架</strong>：传播行为不是「事务的隔离级别」，它回答的是——<strong>调用这个方法时如果外层已经有事务，我该怎么办</strong>。答案只有四种动作：加入、挂起后新建、不用事务、报错。</p><p><strong>七个值按官方 javadoc 的描述</strong>：</p><ul><li><code>REQUIRED</code>（默认）：支持当前事务，没有就新建一个。</li><li><code>SUPPORTS</code>：支持当前事务，没有就以非事务方式执行。</li><li><code>MANDATORY</code>：支持当前事务，没有就抛异常。</li><li><code>REQUIRES_NEW</code>：新建事务，如果当前有事务就<strong>挂起</strong>它。</li><li><code>NOT_SUPPORTED</code>：以非事务方式执行，如果当前有事务就挂起它。</li><li><code>NEVER</code>：以非事务方式执行，如果当前有事务就抛异常。</li><li><code>NESTED</code>：当前有事务就在<strong>嵌套事务</strong>里执行，没有就等同于 <code>REQUIRED</code>。</li></ul><p><strong>一句话记住三个常用的</strong>：<code>REQUIRED</code> 同生共死，<code>REQUIRES_NEW</code> 各安天命，<code>NESTED</code> 父子连坐但子可以先退一步（回滚到 savepoint）。</p>' },
      { h: '展开：三个必须说清的区别', html: '<p><strong>1. REQUIRED 是加入同一个物理事务，不是嵌套。</strong>内层抛异常，整个事务被标记为 rollback-only；即使外层 catch 住异常想继续提交，也提交不了。官方 <code>AbstractPlatformTransactionManager</code> 的 javadoc 写得很直白：参与事务失败后「该事务会被全局标记为 rollback-only。这种事务唯一可能的结果就是回滚：事务发起者<strong>无法</strong>再让它提交」。默认还只在<strong>最外层事务边界</strong>抛 <code>UnexpectedRollbackException</code>，所以现象常常是「内层异常我明明 catch 了，最后提交时却炸了」。</p><p><strong>2. REQUIRES_NEW 是真的新事务，外层被挂起。</strong>内外可以独立提交或回滚：内层失败回滚，外层照样能提交；外层回滚，也不会撤销内层已提交的数据。代价是要额外占一个连接——官方 javadoc 提醒的是「事务挂起并非所有事务管理器都开箱即用」，尤其 <code>JtaTransactionManager</code> 需要容器提供底层事务管理器；而「嵌套多层 REQUIRES_NEW 打满连接池」属于工程实践结论，文档没写。</p><p><strong>3. NESTED 不是新事务，是 savepoint。</strong>它仍然跑在外层同一个物理事务里，只是打了个保存点，内层失败可以只回滚到保存点。官方 javadoc 明确：真正的嵌套事务「只在特定事务管理器上生效，开箱即用只有 JDBC 的 <code>DataSourceTransactionManager</code>」。所以把 NESTED 说成「嵌套新事务」是错的。</p><p><strong>还有一条容易被忽略的约束</strong>：官方表格里写明，<code>isolation</code>、<code>timeout</code>、<code>readOnly</code> 这三个属性<strong>只对 <code>REQUIRED</code> 和 <code>REQUIRES_NEW</code> 生效</strong>。给 <code>SUPPORTS</code> 配隔离级别，等于没配。</p>' },
      { h: '场景与取舍', html: '<p><strong>主业务一律 REQUIRED</strong>。下单扣库存、写订单、扣余额必须同生共死，这是默认值存在的理由。</p><p><strong>「旁路记录必须独立保留」才用 REQUIRES_NEW</strong>。典型场景是审计日志、操作流水、失败记录：主业务回滚了，这条记录也要留着。判断标准是语义，不是「我想让它不回滚」。</p><p><strong>批量处理用 NESTED 做局部回滚</strong>。一批 100 条，每条一个 savepoint，失败只跳过那一条。但要注意它依赖数据库 savepoint 支持，且长事务里 savepoint 太多会拖慢。</p><p><strong>只读查询用 SUPPORTS 或 NOT_SUPPORTED 要谨慎</strong>。<code>readOnly=true</code> 会提示优化器、部分驱动会真的把连接设为只读，在里面写数据会直接报错。想「顺便省点开销」就把写操作包进只读事务，是自找麻烦。</p><p><strong>MANDATORY 和 NEVER 是防御性约束</strong>，用在框架层或 SPI 上，用来强制「这段代码必须在/必须不在事务里」，业务代码很少用。</p>' },
      { h: '高频追问', html: '<ul><li><strong>REQUIRED 的内层方法抛异常，外层 catch 了，为什么最后还是回滚？</strong>因为内层参与的是同一个物理事务，失败时把<strong>全局</strong>标记成了 rollback-only，外层提交时检测到标记只能回滚，并抛 <code>UnexpectedRollbackException</code>。要真隔离，内层得用 <code>REQUIRES_NEW</code>。</li><li><strong>REQUIRES_NEW 会不会死锁？</strong>会。内外事务持有不同连接、访问相同行时可能互相等待；而且外层连接没释放，内层还要再要一个，并发一高就容易耗尽连接池。</li><li><strong>NESTED 在外层没有事务时是什么行为？</strong>等同 <code>REQUIRED</code>，官方描述就是这么写的。</li><li><strong>传播行为在自调用下生效吗？</strong>不生效。自调用不经过代理，事务拦截器根本没被触发，讨论传播行为没有意义——排查顺序应该是「先确认走没走代理」。</li><li><strong>一个方法能配多个传播行为吗？</strong>不能，一个 <code>@Transactional</code> 只有一个 <code>propagation</code>。类级别和方法级别同时存在时，方法级别覆盖类级别。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>把 NESTED 说成「新事务」</strong>。它是同一个物理事务里的 savepoint，跟 <code>REQUIRES_NEW</code> 完全不是一回事。</li><li><strong>把 <code>REQUIRES_NEW</code> 当「不回滚开关」用</strong>。它带来独立连接和潜在死锁，语义是「独立事务」，不是「免疫回滚」。</li><li><strong>说不出默认值</strong>。七种背得再熟，答不出「默认 REQUIRED」就是没抓住重点。</li><li><strong>把传播行为和隔离级别混为一谈</strong>。前者管事务边界怎么合并，后者管并发读写可见性。</li><li><strong>以为配了 <code>readOnly=true</code> 就不会写库</strong>。它只是提示 + 连接级只读，真写了会报错而不是被静默忽略。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Spring 事务传播行为与失效场景排查', url: 'https://bbs.huaweicloud.cn/blogs/512550', note: '确认高频追问集中在 REQUIRED/REQUIRES_NEW/NESTED 的差异、UnexpectedRollbackException，以及 REQUIRES_NEW 的连接数代价' },
      { title: 'Spring 事务传播：REQUIRES_NEW 与 NESTED 的边界', url: 'https://schooltools.blog.csdn.net/article/details/170335928', note: '常见答法是「REQUIRED 同生共死、REQUIRES_NEW 各安天命、NESTED 父子连坐」，用于确认面试表述习惯' }
    ],
    refs: [
      { title: 'Spring Framework - Propagation 枚举 javadoc', url: 'https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/annotation/Propagation.html', supports: '七个传播常量的官方描述；REQUIRED 是默认值；REQUIRES_NEW 挂起当前事务；NESTED 开箱仅 DataSourceTransactionManager 支持；挂起并非所有事务管理器开箱可用' },
      { title: 'Spring Framework - Using @Transactional', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html', supports: '默认传播为 PROPAGATION_REQUIRED；isolation/timeout/readOnly 仅对 REQUIRED 与 REQUIRES_NEW 生效；默认回滚规则为 RuntimeException 与 Error' },
      { title: 'spring-framework 源码 - AbstractPlatformTransactionManager', url: 'https://github.com/spring-projects/spring-framework/blob/main/spring-tx/src/main/java/org/springframework/transaction/support/AbstractPlatformTransactionManager.java', supports: 'globalRollbackOnParticipationFailure 默认 true，参与事务失败即全局标记 rollback-only，发起者无法再提交；UnexpectedRollbackException 默认只在最外层事务边界抛出' }
    ]
  },
  {
    id: 'spring-tx-invalid',
    title: '加了 @Transactional 为什么没有回滚？',
    category: 'Spring',
    date: '2026-12-02',
    time: '18:40',
    read: 7,
    hot: true,
    tags: ['@Transactional', '事务失效', '自调用', 'rollbackFor'],
    summary: '四个边界逐层排查：调用有没有走代理、异常有没有传到拦截器并命中回滚规则、传播行为是不是把事务拆开了、SQL 和事务管理器是不是同一个连接。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>先给结论</strong>：声明式事务不是「注解一贴就回滚」，它靠 AOP 代理在方法前后开事务、提交或回滚。所以失效只有四种可能，按这个顺序排查：</p><ul><li><strong>代理边界</strong>：调用有没有经过代理？同类自调用、自己 <code>new</code>、<code>private</code>/<code>final</code> 方法、初始化阶段调用，都会绕过增强。</li><li><strong>异常边界</strong>：异常有没有传到事务拦截器？被 catch 吞掉就不会回滚；默认只回滚 <code>RuntimeException</code> 和 <code>Error</code>，受检异常要配 <code>rollbackFor</code>。</li><li><strong>传播边界</strong>：<code>REQUIRES_NEW</code> 已经把数据独立提交了，外层回滚撤不回来。</li><li><strong>资源边界</strong>：SQL 是不是同一个数据源、同一个连接、同一个事务管理器？异步线程、多数据源、非事务引擎都会让事务落空。</li></ul><p><strong>最常被问的第一名是自调用</strong>，因为代码看起来完全正确：同类里 A 方法调 B 方法，B 上有 <code>@Transactional</code>，但调用是 <code>this.b()</code>，不经过代理，注解等于没写。</p>' },
      { h: '展开：官方原文怎么说的', html: '<p><strong>自调用</strong>。官方原文：「在代理模式（默认）下，只有通过代理进来的<strong>外部</strong>方法调用才会被拦截。这意味着自调用（目标对象内部一个方法调用另一个方法）在运行时不会产生真正的事务，即使被调用的方法标了 <code>@Transactional</code>。」同一段还提醒：<code>@PostConstruct</code> 这类初始化代码里也不能依赖它，因为代理还没完全初始化。</p><p><strong>回滚规则</strong>。官方列的默认设置很明确：「任何 <code>RuntimeException</code> 或 <code>Error</code> 触发回滚，任何受检 <code>Exception</code> 不回滚。」所以要回滚受检异常，必须 <code>rollbackFor = Exception.class</code>。从 6.2 起还可以全局改默认：<code>@EnableTransactionManagement(rollbackOn = ALL_EXCEPTIONS)</code>。</p><p><strong>方法可见性</strong>。这条网上错得最多。官方现在的说法是：<code>@Transactional</code> 通常用在 <code>public</code> 方法上；<strong>从 6.0 起，基于类的代理（CGLIB）默认也支持 <code>protected</code> 和包级可见方法</strong>；但基于接口的代理，事务方法必须是 <code>public</code> 且在接口里声明。想统一成「只要非 public 就忽略」，可以配 <code>publicMethodsOnly</code>。</p><p><strong>注解放哪</strong>。官方建议标在<strong>具体类的方法</strong>上，而不是接口方法上：Java 注解不会从接口继承，用 AspectJ 模式时接口上的注解会被直接忽略，「代码看起来能用，直到你测回滚场景」。</p>' },
      { h: '场景与取舍', html: '<p><strong>自调用怎么改</strong>：抽到另一个 bean（最干净）；注入自身引用走代理；<code>AopContext.currentProxy()</code>（官方明确不推荐，还要求开 <code>exposeProxy</code>）。选第一个，别为了少建一个类把可读性搭进去。</p><p><strong>受检异常</strong>：项目里统一 <code>rollbackFor = Exception.class</code> 是最省事的做法，官方也说除非你依赖 EJB 那种「业务异常也提交」的语义，否则建议切到 <code>ALL_EXCEPTIONS</code>。</p><p><strong>吞异常</strong>：<code>try { ... } catch (Exception e) { log.error(...) }</code> 之后方法正常返回，拦截器看到的是正常结束，直接提交。要么往外抛，要么显式 <code>TransactionAspectSupport.currentTransactionStatus().setRollbackOnly()</code>。</p><p><strong>长事务</strong>：事务方法里做 HTTP 调用、发 MQ，会把事务拉长到秒级，连接池很快耗尽。正确做法是先在事务里落库，提交后用 <code>TransactionSynchronization#afterCommit</code> 再发消息。</p>' },
      { h: '高频追问', html: '<ul><li><strong>为什么非 public 也可能生效？</strong>因为 CGLIB 是子类代理，能重写 <code>protected</code> 和包级可见方法；6.0 起不再一刀切要求 public。JDK 代理则必须 public 且在接口里。</li><li><strong>事务方法里新开线程写库，会跟着回滚吗？</strong>不会。<code>ThreadLocal</code> 绑定的连接不跨线程，新线程是另一个连接、另一个事务，主事务回滚管不到它。</li><li><strong>多数据源为什么事务不生效？</strong>事务管理器绑定的是某个数据源，操作走了另一个数据源就不在同一个事务里。要分布式事务就得上 XA 或 TCC/Saga。</li><li><strong>MyISAM 表加事务有用吗？</strong>没用。数据库引擎本身不支持事务，Spring 再包一层也回滚不了。</li><li><strong>怎么确认事务到底生效没？</strong>开事务日志（<code>logging.level.org.springframework.transaction=DEBUG</code>），看有没有「Creating new transaction」「Initiating transaction rollback」。比猜快得多。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>答「配置错了」就结束</strong>。要给出四层边界和排查顺序，这才是面试官想听的。</li><li><strong>说「非 public 一定失效」</strong>。6.0 起 CGLIB 代理下 <code>protected</code>/包级可见可以生效。</li><li><strong>忘了异常被 catch 这一条</strong>。这是仅次于自调用的高频原因。</li><li><strong>以为 <code>@Transactional</code> 加在 Controller 上也一样</strong>。能生效，但事务边界套在 Web 层会把参数校验、序列化都圈进去，属于设计问题。</li><li><strong>忽略 <code>rollbackFor</code> 只影响受检异常</strong>。对 <code>RuntimeException</code> 加不加都回滚，加它不是为了「更安全」，是为了覆盖受检异常。</li></ul>' }
    ],
    sourceHints: [
      { title: 'Spring 事务为什么会失效（四层边界排查）', url: 'https://stack.i-tudou.com/devpedia-hub/interview/career-planning/knowledge-notes/spring/spring-transaction-failure-interview.html', note: '确认面试标准结构是「代理边界 / 异常边界 / 传播边界 / 资源边界」四层，而不是罗列零散原因' },
      { title: 'Spring 事务传播行为与失效场景排查', url: 'https://bbs.huaweicloud.cn/blogs/512550', note: '常见追问包括自调用、吞异常、readOnly 里写数据、事务里做远程调用' }
    ],
    refs: [
      { title: 'Spring Framework - Using @Transactional', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html', supports: '代理模式下只有外部调用被拦截、自调用不产生事务；默认回滚 RuntimeException 与 Error、受检异常不回滚；6.0 起类代理支持 protected 与包级可见方法；建议注解标在具体类上' },
      { title: 'Spring Framework - Transaction Management（回滚规则与 AFTER_COMMIT）', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction.html', supports: '声明式事务基于 AOP 代理；rollbackFor/noRollbackFor 的语义；事务同步回调可用于提交后再执行副作用' },
      { title: 'Spring Framework - Propagation 枚举 javadoc', url: 'https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/annotation/Propagation.html', supports: 'REQUIRES_NEW 会挂起当前事务并独立提交，因此外层回滚无法撤销内层已提交的数据' }
    ]
  },
  {
    id: 'springboot-auto-configuration',
    title: 'Spring Boot 自动装配的原理是什么？',
    category: 'Spring',
    date: '2026-12-02',
    time: '18:35',
    read: 8,
    hot: true,
    tags: ['Spring Boot', '自动装配', 'EnableAutoConfiguration', '条件注解'],
    summary: '一条链：@EnableAutoConfiguration 导入选择器 → 从 AutoConfiguration.imports 读候选类 → 去重排除 → 条件过滤 → 当普通 @Configuration 注册。每个自动配置类再靠 @Conditional 决定自己生不生效。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>一条链背下来</strong>：</p><ul><li><code>@SpringBootApplication</code> 是三个注解的组合：<code>@SpringBootConfiguration</code>（本质是 <code>@Configuration</code>）、<code>@ComponentScan</code>、<code>@EnableAutoConfiguration</code>。</li><li><code>@EnableAutoConfiguration</code> 上标了 <code>@Import(AutoConfigurationImportSelector.class)</code>，把「找哪些配置类」这件事交给选择器。</li><li>选择器从 <code>META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports</code> 读出候选类名清单。</li><li>去重、扣掉 <code>exclude</code>、做一轮条件过滤，剩下的当普通 <code>@Configuration</code> 注册进容器。</li><li>每个自动配置类内部再用 <code>@ConditionalOnClass</code>、<code>@ConditionalOnMissingBean</code> 这类条件，决定自己要不要真的产出 bean。</li></ul><p><strong>一句话本质</strong>：自动装配不是「运行期魔法」，它只是「提前写好一堆 <code>@Configuration</code>，按 classpath 和你已有的 bean 决定哪些生效」。官方对 <code>@EnableAutoConfiguration</code> 的描述就是「尝试猜测并配置你可能需要的 bean，通常基于 classpath 和你已定义的 bean」。</p><p><strong>一个必须记住的顺序</strong>：官方的原句是「自动配置总是在用户定义的 bean 注册之后才被应用」。所以你的 <code>@Bean</code> 能覆盖自动配置的默认值，靠的就是这个先后顺序加 <code>@ConditionalOnMissingBean</code>。</p>' },
      { h: '展开：候选清单从哪来，版本差异最大', html: '<p><strong>注册文件（Boot 3 的唯一入口）</strong>：</p><pre><code>META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports</code></pre><p>内容是一行一个全限定类名，支持 <code>#</code> 注释；如果自动配置类是内部类，要用 <code>$</code> 连接外部类名，例如 <code>com.example.Outer$NestedAutoConfiguration</code>。</p><p><strong>版本差异是这道题的坑</strong>：Boot 2.6 及更早，自动配置类写在 <code>META-INF/spring.factories</code> 的 <code>EnableAutoConfiguration</code> 键下；2.7 引入 imports 文件并兼容旧方式；<strong>到 Boot 3，源码里已经只读 imports 文件</strong>。我核对过 3.5.x 的 <code>AutoConfigurationImportSelector</code>，候选类完全由 <code>ImportCandidates.load(...)</code> 提供，拼出来的路径就是上面那一串，全文没有从 <code>spring.factories</code> 取自动配置类的代码。</p><p><strong>选择器的实际流程</strong>（源码 <code>getAutoConfigurationEntry</code>，七步）：</p><pre><code>1. isEnabled(...)             是否被 spring.boot.enableautoconfiguration 关掉\n2. getAttributes(...)         读出 exclude / excludeName\n3. getCandidateConfigurations 从 imports 文件加载候选类\n4. removeDuplicates(...)      去重\n5. getExclusions(...)         合并注解与 spring.autoconfigure.exclude\n6. checkExcludedClasses(...)  校验排除项是否存在（写错会报错）\n7. 过滤 + 发布事件            先用 AutoConfigurationImportFilter 粗筛，再交给容器注册</code></pre><p><strong>这里有个容易忽略的细节</strong>：第 7 步的粗筛用的是 <code>AutoConfigurationImportFilter</code>（典型实现是 <code>OnClassCondition</code>、<code>OnWebApplicationCondition</code>），它们本身还是通过 <code>SpringFactoriesLoader</code> 加载的。所以「<code>spring.factories</code> 在 Boot 3 完全没用」也不对——它只是不再是自动配置类的注册入口，其他扩展点仍在用。</p>' },
      { h: '场景与取舍', html: '<p><strong>想覆盖某个默认 bean</strong>：自己声明一个同类型 <code>@Bean</code> 就行。自动配置里普遍标了 <code>@ConditionalOnMissingBean</code>，看到你已经有就退让。官方把这一点叫「非侵入式」：你随时可以替换自动配置的某一部分。</p><p><strong>想彻底关掉某个自动配置</strong>：<code>@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)</code>，类不在 classpath 时用 <code>excludeName</code>，或者统一配 <code>spring.autoconfigure.exclude</code>。注意官方提醒：自动配置类虽然是 public，但只有<strong>类名</strong>算公开 API，里面的嵌套配置类、<code>@Bean</code> 方法都是内部实现，不要直接依赖。</p><p><strong>想知道「到底哪些生效、为什么」</strong>：启动加 <code>--debug</code>，会打印条件评估报告，正匹配、负匹配一目了然。这比逐个猜 <code>@ConditionalOnClass</code> 快得多。</p><p><strong>自己写自动配置时</strong>：用 <code>@AutoConfiguration</code>（它本身被 <code>@Configuration</code> 元注解标注），并且<strong>只能通过 imports 文件被加载</strong>——官方明确要求放在专门的包里、绝对不要被组件扫描到，也不要让自动配置类自己开组件扫描，需要引入别的配置就用 <code>@Import</code>。</p>' },
      { h: '高频追问', html: '<ul><li><strong>@ConditionalOnMissingBean 为什么强调只能用在自动配置类上？</strong>官方解释是：这类条件按「目前已处理到的 bean 定义」判断，顺序敏感。自动配置保证在用户 bean 之后加载，所以判断才可靠；普通配置类里用，结果取决于加载顺序。</li><li><strong>条件注解写在 @Bean 方法上有什么坑？</strong>方法返回值类型会被提前解析，类不存在时 JVM 已经加载了方法引用，可能直接炸。官方给的解法是把条件放到一个内部 <code>@Configuration</code> 类上做隔离。</li><li><strong>自动配置类之间怎么定顺序？</strong><code>@AutoConfigureBefore</code>、<code>@AutoConfigureAfter</code>，或者 <code>@AutoConfigureOrder</code>。但官方提醒：顺序只影响 <code>@Bean</code> 定义的注册先后，不影响 bean 的实际创建顺序——创建顺序由依赖关系决定。</li><li><strong>为什么我的自动配置类写了却不生效？</strong>先查三件事：imports 文件路径和文件名对不对（少个点、多个 s 都算错）、类有没有被组件扫描到导致提前注册、条件注解有没有把自己排除掉。</li><li><strong>@SpringBootApplication 能不能标两个？</strong>不该。官方建议只在一个主配置类上加一个 <code>@SpringBootApplication</code> 或 <code>@EnableAutoConfiguration</code>。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>说「自动装配靠 spring.factories 的 SPI 机制」</strong>。这是 2.x 的答案，Boot 3 已改为 imports 文件；说的时候必须带版本。</li><li><strong>说「启动时把一百多个自动配置类全加载进容器」</strong>。是「先读候选、再过滤、最后按条件评估」，大部分连 <code>@Configuration</code> 都不会注册。</li><li><strong>把 <code>@EnableAutoConfiguration</code> 说成 SPI 注解</strong>。它的机制是 <code>@Import</code> + <code>ImportSelector</code>，只是读文件的方式像 SPI。</li><li><strong>说自动配置先于用户 bean</strong>。官方明确相反：自动配置在用户 bean 注册之后应用，这正是可覆盖性的来源。</li><li><strong>忽略 <code>exclude</code> 与 <code>spring.autoconfigure.exclude</code> 两个入口</strong>。被问「怎么关掉某个自动配置」时只答注解，会显得没在项目里真用过。</li></ul>' }
    ],
    sourceHints: [
      { title: 'JavaGuide - SpringBoot 自动装配原理详解', url: 'https://javaguide.cn/system-design/framework/spring/spring-boot-auto-assembly-principles.html', note: '确认标准答法是「@SpringBootApplication → @EnableAutoConfiguration → AutoConfigurationImportSelector → 注册文件 → 条件过滤」，并明确了 2.7/3.0 的注册方式变化' },
      { title: '腾讯云 - 面试高频题：springBoot 自动装配的原理你能说出来吗', url: 'https://cloud.tencent.com/developer/article/1674602', note: '常见追问是「加载了多少个自动配置类」「怎么按需加载」「条件注解有哪些」' }
    ],
    refs: [
      { title: 'Spring Boot - Auto-configuration', url: 'https://docs.spring.io/spring-boot/reference/using/auto-configuration.html', supports: '基于 classpath 与已有 bean 猜测配置；非侵入、可逐步替换；--debug 打印条件评估报告；exclude/excludeName 与 spring.autoconfigure.exclude' },
      { title: 'Spring Boot - EnableAutoConfiguration javadoc', url: 'https://docs.spring.io/spring-boot/api/java/org/springframework/boot/autoconfigure/EnableAutoConfiguration.html', supports: '自动配置类用 ImportCandidates 定位；通常是 @Conditional bean（多为 ConditionalOnClass 与 ConditionalOnMissingBean）；自动配置总是在用户 bean 注册之后应用' },
      { title: 'Spring Boot - Creating Your Own Auto-configuration', url: 'https://docs.spring.io/spring-boot/reference/features/developing-auto-configuration.html', supports: '@AutoConfiguration 元注解即 @Configuration；必须只通过 imports 文件加载、不得被组件扫描；imports 文件格式与 $ 嵌套类写法；before/after 排序只影响 bean 定义顺序' },
      { title: 'spring-boot 源码 - AutoConfigurationImportSelector (v3.5.6)', url: 'https://github.com/spring-projects/spring-boot/blob/v3.5.6/spring-boot-project/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/AutoConfigurationImportSelector.java', supports: '候选类由 ImportCandidates.load 读取、路径为 META-INF/spring/<注解全名>.imports；getAutoConfigurationEntry 的去重/排除/校验/过滤七步；ImportFilter 仍通过 SpringFactoriesLoader 加载' }
    ]
  },
  {
    id: 'springboot-starter',
    title: '怎么自定义一个 Starter？',
    category: 'Spring',
    date: '2026-12-02',
    time: '18:30',
    read: 6,
    hot: false,
    tags: ['Starter', '自动配置', 'ConfigurationProperties', '依赖聚合'],
    summary: '两个模块：autoconfigure 放自动配置代码和配置项，starter 是个空 jar 只做依赖聚合。命名不能以 spring-boot 开头，且要直接或间接依赖 spring-boot-starter。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>官方对 starter 的定性很直接</strong>：「starter 实际上是一个空 jar。它唯一的目的是提供使用某个库所需的依赖。」所以自定义 starter 不是「写一个带逻辑的模块」，而是「写自动配置 + 用空 jar 聚合依赖」。</p><p><strong>标准做法是两个模块</strong>：</p><ul><li><code>acme-spring-boot</code>：放自动配置代码、<code>@ConfigurationProperties</code> 配置项、以及给用户扩展用的回调接口。</li><li><code>acme-spring-boot-starter</code>：只提供依赖——依赖 <code>acme-spring-boot</code>、该库必需的依赖、以及必要的其他 starter。</li></ul><p><strong>三个硬性规范</strong>：模块名<strong>不要以 <code>spring-boot</code> 开头</strong>（哪怕 groupId 不同）；starter 必须<strong>直接或间接依赖 <code>spring-boot-starter</code></strong>；<strong>不要包含可选依赖</strong>，因为你对使用方的项目一无所知。</p><p><strong>让自动配置生效的关键一步</strong>：在 <code>acme-spring-boot</code> 里建 <code>META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports</code>，一行写一个自动配置类全限定名。少了这个文件，用户引了依赖也什么都不会发生。</p>' },
      { h: '展开：两个模块各自长什么样', html: '<p><strong>autoconfigure 模块的结构</strong>：</p><pre><code>acme-spring-boot/\n  src/main/java/com/acme/\n    AcmeAutoConfiguration.java       // @AutoConfiguration + @ConditionalOnClass\n    AcmeProperties.java              // @ConfigurationProperties(prefix = "acme")\n  src/main/resources/META-INF/spring/\n    org.springframework.boot.autoconfigure.AutoConfiguration.imports\n        -> com.acme.AcmeAutoConfiguration</code></pre><p><strong>自动配置类的写法</strong>：标 <code>@AutoConfiguration</code>（它本身带 <code>@Configuration</code>），配 <code>@ConditionalOnClass</code> 保证类不在 classpath 时整段跳过，每个 <code>@Bean</code> 上再标 <code>@ConditionalOnMissingBean</code>，用户自己定义同类型 bean 时就自动退让。这就是「默认可用、可覆盖」的实现方式。</p><p><strong>为什么 starter 是空 jar 还有意义</strong>：它把「用这个库需要哪些依赖」这个知识固化成一次依赖声明。用户不用去读文档凑依赖、也不会因为版本组合装错。官方还特别说明：starter 必须引用核心 <code>spring-boot-starter</code>（如果它已经依赖了别的 starter 就不用重复加），否则 Spring Boot 的核心能力不会生效。</p><p><strong>为什么自动配置类不能被组件扫描到</strong>：官方要求「自动配置只能通过 imports 文件被加载」，要放在独立包空间、绝不能被 <code>@ComponentScan</code> 扫到，也不能让自动配置类自己开组件扫描。原因是条件注解的判断依赖加载顺序，被提前扫描注册会让 <code>@ConditionalOnMissingBean</code> 判断失真。</p>' },
      { h: '场景与取舍', html: '<p><strong>一个模块还是两个？</strong>官方说得很清楚：两模块拆分「绝不是必须的」。如果自动配置很简单、没有可选特性，直接合成一个 <code>acme-spring-boot-starter</code> 就行。只有当这个库有多个形态、可选功能，或者你希望别人能基于 autoconfigure 模块自己做一套 starter 时，才值得拆。</p><p><strong>要不要暴露配置项？</strong>要。给一组有命名空间的 key（<code>acme.*</code>），用 <code>@ConfigurationProperties</code> 绑定，比让用户写一堆 <code>@Bean</code> 友好得多，也自带 IDE 提示和校验能力。</p><p><strong>测试专用 starter</strong>：官方提到可以按同样原则做一个 test 作用域的 starter（命名 <code>acme-spring-boot-starter-test</code>），用来把外部依赖替换成内存实现。</p><p><strong>别做的事</strong>：不要假设使用方的项目结构，不要塞可选依赖，不要在 starter 里写业务代码——这些都会让「引一个依赖就能用」这个承诺失效。</p>' },
      { h: '高频追问', html: '<ul><li><strong>用户想覆盖我提供的默认 bean，怎么办？</strong>他会自然覆盖，前提是你每个 <code>@Bean</code> 都标了 <code>@ConditionalOnMissingBean</code>。漏标就变成「两个同类型 bean，注入时报 NoUniqueBeanDefinitionException」。</li><li><strong>我的自动配置要依赖另一个自动配置的顺序，怎么写？</strong><code>@AutoConfiguration(after = DataSourceAutoConfiguration.class)</code> 或 <code>@AutoConfigureAfter</code>。记住它只调 <code>@Bean</code> 定义的注册顺序。</li><li><strong>用户怎么关掉我的自动配置？</strong><code>@SpringBootApplication(exclude = AcmeAutoConfiguration.class)</code> 或配 <code>spring.autoconfigure.exclude</code>。所以类名要稳定，官方也把类名视为唯一公开 API。</li><li><strong>starter 和 autoconfigure 的依赖方向？</strong>starter 依赖 autoconfigure，绝不能反过来。反过来就形成「代码模块依赖聚合模块」的倒挂，别人单独用 autoconfigure 时会被迫拖进一堆依赖。</li><li><strong>引了 starter 却没生效，先查什么？</strong>先查 imports 文件是不是在 <code>src/main/resources/META-INF/spring/</code> 下、文件名是否完全一致、类名有没有写错；再查条件注解是否把自己排除了；最后看 <code>--debug</code> 的条件报告。</li></ul>' },
      { h: '易错点', html: '<ul><li><strong>把 starter 写成有代码的模块</strong>。代码应该在 autoconfigure 模块，starter 只做依赖聚合。</li><li><strong>用 <code>spring-boot</code> 开头命名</strong>。官方明确禁止，理由是「我们未来可能官方支持你自动配置的东西」。</li><li><strong>忘了 imports 文件</strong>。这是实操里最常见的原因：代码、条件、依赖都对，就是不生效。</li><li><strong>在 starter 里塞可选依赖</strong>。会让不需要该功能的使用方被迫引入，官方明确说不要。</li><li><strong>把自动配置类放进主应用的扫描包</strong>。会被 <code>@ComponentScan</code> 提前注册，条件判断失真，且排除功能会失效。</li></ul>' }
    ],
    sourceHints: [
      { title: 'JavaGuide - SpringBoot 自动装配原理详解（如何实现一个 Starter）', url: 'https://javaguide.cn/system-design/framework/spring/spring-boot-auto-assembly-principles.html', note: '确认「如何实现一个 Starter」是自动装配题的固定追问，标准结构是 autoconfigure + starter 两模块' },
      { title: '腾讯云 - 面试高频题：springBoot 自动装配的原理你能说出来吗', url: 'https://cloud.tencent.com/developer/article/1674602', note: '常见追问是 starter 与自动配置类的关系、为什么引一个依赖就能用' }
    ],
    refs: [
      { title: 'Spring Boot - Creating Your Own Starter', url: 'https://docs.spring.io/spring-boot/reference/features/developing-auto-configuration.html', supports: 'starter 实际上是一个空 jar、唯一目的是提供依赖；acme-spring-boot 与 acme-spring-boot-starter 两模块职责；不得用 spring-boot 前缀；必须直接或间接依赖 spring-boot-starter；不要包含可选依赖；两模块拆分非必须' },
      { title: 'Spring Boot - Auto-configuration', url: 'https://docs.spring.io/spring-boot/reference/using/auto-configuration.html', supports: '自动配置非侵入、可逐步替换；用户自定义 bean 会让默认配置退让' },
      { title: 'Spring Boot - EnableAutoConfiguration javadoc', url: 'https://docs.spring.io/spring-boot/api/java/org/springframework/boot/autoconfigure/EnableAutoConfiguration.html', supports: '自动配置类通常使用 ConditionalOnClass 与 ConditionalOnMissingBean；自动配置在用户 bean 注册之后应用，这是可覆盖性的来源' }
    ]
  },
  {
    id: 'microservices-what-and-cost',
    title: '什么是微服务？和单体架构有什么区别？',
    category: '微服务',
    date: '2026-12-02',
    time: '20:55',
    read: 7,
    hot: true,
    tags: ['微服务', '单体架构', '架构选型'],
    summary: '把应用按业务能力拆成一组可独立部署的小服务，各自管自己的数据。判断标准是能否独立开发、部署、扩缩容，不是进程数量。',
    sections: [
      { h: '30 秒速答', html: '<p>微服务是把一个应用<strong>按业务能力拆成一组小服务</strong>，每个服务独立进程、独立部署，通过轻量级协议（HTTP、gRPC、消息）通信，并且各自管理自己的数据。</p><p>判断标准不是「进程多」，而是三条：能不能<strong>独立开发部署</strong>、能不能<strong>独立扩缩容</strong>、<strong>数据边界是否清晰</strong>。三条都不满足，就只是把单体拆成了几个必须一起发版的「分布式单体」。</p><p>相对单体，它换来独立交付、局部扩容、故障隔离、技术异构；代价是网络调用、分布式事务、运维和可观测性成本。一句话：<strong>用系统复杂度换独立演进能力，不是默认更先进</strong>。</p>' },
      { h: '定义里的每一句都有出处', html: '<p>Martin Fowler 与 James Lewis 在 2014 年那篇定义性文章里写的是：把单一应用开发为<strong>一组小服务</strong>，每个服务跑在自己的进程里，用轻量级机制（常常是 HTTP 资源 API）通信；服务<strong>围绕业务能力构建</strong>，由全自动部署机制<strong>独立部署</strong>；对这些服务的集中管理降到最低，可以用不同语言、不同存储技术。</p><p>这段话里有四个可考点：</p><ul><li><strong>服务而不是库</strong>：官方对组件的定义是「可独立替换和升级的软件单元」。库是链进程序的、内存内调用；服务是进程外的。选服务而不是库的<strong>主要理由就是可独立部署</strong>——改一个库要重发整个应用，改一个服务只重发那一个。</li><li><strong>围绕业务能力</strong>：不是围绕技术分层。按 controller / service / dao 拆出来的三个「服务」，任何需求都要同时改三个，这不叫微服务。</li><li><strong>去中心化数据管理</strong>：单体偏好一个逻辑库，微服务偏好每个服务管自己的库，官方把这叫 Polyglot Persistence。落到概念模型上就是 DDD 的<strong>限界上下文</strong>——不同系统对同一个词的模型本来就不同。</li><li><strong>接受最终一致</strong>：原文明确说分布式事务「出了名的难实现」，所以微服务强调服务之间的<strong>无事务协调</strong>，一致性只到最终一致，问题靠补偿操作解决。</li></ul>' },
      { h: '和单体的四个维度对比', html: '<p>面试里最好按四个维度答，每个维度一句话就够：</p><ul><li><strong>开发</strong>：单体一个代码库，人多就冲突；微服务一个服务一个库，小团队端到端负责。</li><li><strong>部署</strong>：单体改一行全量发布；微服务只发改动的那一个，影响面小。</li><li><strong>扩展</strong>：单体只能整体扩容；微服务只扩压力大的那个服务。</li><li><strong>容错</strong>：单体一个模块 OOM 整个进程挂；微服务能靠隔离和熔断把故障圈在一个服务里。</li></ul><p>四条都要加限定词。扩展只在「各服务负载差异大」时划算，如果所有服务压力同步涨，拆开只是多了网络开销。容错也一样：<strong>不设计超时和隔离，拆开只是让故障传播得更快</strong>。</p>' },
      { h: '官方自己列了哪些代价', html: '<p>这段最容易被忽略，但面试官最爱追问「那你为什么不直接上微服务」。</p><ul><li><strong>远程调用更贵</strong>：原文说远程调用比进程内调用昂贵得多，所以远程 API 必须<strong>更粗粒度</strong>，用起来更别扭。</li><li><strong>必须为失败而设计</strong>：任何调用都可能因为提供方不可用而失败，客户端要尽可能优雅地响应。原文说这相对单体是<strong>额外的复杂度</strong>。</li><li><strong>重构变难</strong>：跨服务移动代码很难，接口变更要各方协调，还要加向后兼容层。</li><li><strong>监控成本上升</strong>：每个服务都要独立监控和日志，服务越多拓扑越复杂、部署越难。</li><li><strong>复杂度只是被搬了位置</strong>：原文有句话很狠——如果组件组合得不干净，你只是把复杂度从组件内部搬到了组件之间的连接上，而连接处<strong>更不显式、更难控制</strong>。</li></ul>' },
      { h: '什么时候不该拆，以及拆错的信号', html: '<p>这几条是工程共识，不是官方定义，但答出来很加分：业务边界还在快速试错期；团队只有几个人、一个人维护三五个服务；没有 CI/CD、没有集中日志和链路追踪；QPS 很低、模块本来耦合紧密。</p><p>没有可观测性就上微服务，排障会变成灾难——这是最多团队踩过的坑。</p><p>判断「拆错了」的信号非常明确：<strong>几个服务必须一起改、一起发版、还共享同一批表</strong>。这已经是分布式单体，拆分的收益一条没拿到，成本全付了。</p>' },
      { h: '高频追问', html: '<ul><li><strong>微服务、分布式、集群有什么区别？</strong>集群是多个实例提供同一种能力，属于扩容和容灾手段；分布式是组件分布在多个节点上协作；微服务是按业务能力拆分、可独立演进，是分布式架构的一种形式。一个单体也能部署成集群，一个分布式系统也不一定是微服务。</li><li><strong>SOA 和微服务什么关系？</strong>没有统一定义，公认的差别是侧重点：SOA 常以 ESB 为中心做企业级集成，服务粒度更粗；微服务强调去中心化、轻量协议、独立部署。答「集成方式与治理方式的差异」即可，别硬背对比表。</li><li><strong>微服务一定性能更好吗？</strong>不一定。进程内调用变成网络调用，多了序列化、连接管理和网络抖动，单次耗时通常更差。它的收益在扩展性和隔离性，不在单请求性能。</li><li><strong>Spring Boot 和 Spring Cloud 什么关系？</strong>Boot 是单个服务的开发框架（自动装配、内嵌容器），Cloud 是在 Boot 之上的一整套分布式治理能力（注册发现、配置、网关、熔断、链路追踪）。</li><li><strong>微服务一定要上容器和 K8s 吗？</strong>不是定义的一部分。容器是部署和隔离手段，能显著降低多服务的交付成本，但用虚拟机 + 自动化脚本一样可以跑微服务。</li></ul>' },
      { h: '易错点', html: '<ul><li>把「拆成多个进程」当定义。真正的定义是业务能力 + 独立部署 + 数据自治。</li><li>只讲优点。面试官问「微服务有什么问题」时答不出代价，这一题基本就废了。</li><li>说微服务「性能更好、开发更快」。开发快只在边界划对、团队能独立负责时成立。</li><li>把微服务和容器、K8s、注册中心绑在一起讲，把实现手段当成了架构定义。</li><li>忽略「分布式单体」这个反面案例，答不出怎么判断拆得对不对。</li></ul>' }
    ],
    sourceHints: [
      { title: 'JavaGuide 面试突击版 - 微服务面试题总结', url: 'https://interview.javaguide.cn/distributed-system/microservices-interview-questions.html', note: '明确区分「服务数量多」与真正定义，并列出分布式单体这一反模式' },
      { title: 'CSDN - Spring Cloud 微服务面试高频题', url: 'https://blog.csdn.net/J_liaty/article/details/158349278', note: '把「什么是微服务、和单体区别」列为微服务基础必问第一题' }
    ],
    refs: [
      { title: 'Martin Fowler - Microservices', url: 'https://martinfowler.com/articles/microservices.html', supports: '定义原文；服务 vs 库与独立部署是选服务的首要理由；每个服务管理自己的数据库与 Polyglot Persistence；强调无事务协调、只接受最终一致与补偿；远程调用更贵所以要更粗粒度；必须为失败而设计；复杂度被搬到连接处' },
      { title: 'microservices.io - Pattern: Microservice architecture', url: 'https://microservices.io/patterns/microservices.html', supports: '把应用组织为两个及以上可独立部署、松耦合的服务，每个服务包含一个或多个子域、拥有独立代码库与部署流水线，API 网关是典型入口；同时列出潜在代价：分布式操作复杂、可能低效、因每个服务独占数据库而需要最终一致的事务管理、运行时紧耦合会降低可用性' }
    ]
  },
  {
    id: 'microservices-service-splitting',
    title: '微服务怎么拆分？服务边界怎么定？',
    category: '微服务',
    date: '2026-12-02',
    time: '20:50',
    read: 7,
    hot: true,
    tags: ['服务拆分', 'DDD', '限界上下文', '数据库边界'],
    summary: '按业务能力和子域拆，不按技术分层拆。三条硬约束：一个服务一个库、不跨服务联表、服务尽量无状态。',
    sections: [
      { h: '30 秒速答', html: '<p>按<strong>业务能力或子域</strong>拆，不按技术分层拆。判断边界看三个信号：这些功能的<strong>变更是否总是一起发生</strong>、<strong>数据是否强耦合</strong>、能不能<strong>由一个团队端到端负责</strong>。</p><p>三条硬约束：一个服务一个库、不跨服务联表、服务尽量无状态。拆完自检一句话——<strong>如果两个服务必须一起改、一起发版、还共享同一批表，那它们本来就是一个服务</strong>。</p>' },
      { h: '为什么按业务能力拆，而不是按技术分层', html: '<p>按 controller / service / dao 拆成三个服务是最常见的错误拆法。它表面上「解耦」了，实际是把一次业务变更从「改一个模块」变成「改三个服务 + 联调 + 三次发版」，耦合没减少，只多了网络。</p><p>官方定义的措辞是「围绕业务能力构建」，落到方法论上就是 DDD 的<strong>限界上下文</strong>：同一个词在不同上下文里含义不同（商品在「商品域」是 SKU，在「履约域」是包裹里的行），把模型强行统一到一个大对象上，就是单体里最顽固的那部分耦合。</p><p>所以拆分的顺序是：先划出业务域和子域，再定每个域里的聚合，最后按「一个聚合的写操作能不能在一个服务内闭环」来定服务边界。跨聚合的强一致需求，往往是边界划错的信号。</p>' },
      { h: '数据边界比接口边界更重要', html: '<p>很多人拆服务只拆代码不拆库，结果服务拆开了、表还在共享，等于没拆。microservices.io 的 Database per Service 模式说得很直接：<strong>让每个服务的持久化数据对它自己私有，只能通过 API 访问，一个服务的事务只涉及它自己的库</strong>。</p><p>落地不必一个服务一台数据库服务器，官方给了三档隔离粒度，从轻到重：</p><ul><li><strong>私有表</strong>：每个服务拥有一组表，只有它能访问。开销最小。</li><li><strong>一个服务一个 schema</strong>：同一个库里按 schema 隔离，归属更清晰。这是性价比最高的选择。</li><li><strong>一个服务一个数据库实例</strong>：只有高吞吐服务才需要。</li></ul><p>官方还专门提了一句很关键的话：要<strong>建立强制壁垒</strong>，比如给每个服务分配不同的数据库账号、用 grants 限制权限。否则「开发者总会忍不住绕过服务 API 直接读别人的表」——这是人性问题，靠自觉没用。</p>' },
      { h: '拆开之后，跨服务查询和事务怎么办', html: '<p>数据私有化必然带来两个新问题，答不出这两个，拆分题就只答了一半：</p><ul><li><strong>跨服务查询</strong>：用 API 组合——由应用层（或网关）分别调两个服务再拼装，join 从数据库搬到应用；数据量大或查询复杂时用 CQRS，维护一个由事件更新的物化视图。</li><li><strong>跨服务事务</strong>：用 Saga（本地事务 + 补偿），而不是分布式事务。官方明确说「因为 CAP，分布式事务最好避免」，而且很多 NoSQL 根本不支持。</li></ul><p>这里有个取舍要讲清：API 组合简单但多一次网络往返、且没有统一的分页排序；CQRS 查询快但是最终一致，还要额外维护视图和事件链路。没有哪种是免费的统一查询方案。</p>' },
      { h: '粒度怎么定：先粗后细', html: '<p>没有「一个服务多少行代码」这种标准答案，能给的判断依据是：</p><ul><li><strong>变更频率</strong>：总是一起改的放一起，几个月都不相关改动的可以分开。</li><li><strong>伸缩特性</strong>：秒杀商品详情和后台报表的流量差几个数量级，适合分开独立扩容。</li><li><strong>团队边界</strong>：一个服务要能被一个小团队端到端负责，包括值班。团队覆盖不了的服务不该存在。</li><li><strong>失败影响</strong>：核心链路（下单支付）和非核心（评论、推荐）要隔离，避免非核心拖垮核心。</li></ul><p>实践上<strong>先粗后细</strong>：先按大域拆成 5～10 个服务跑一段时间，等某块的变更频率和伸缩需求明显独立了再往下拆。反过来「一上来拆 50 个」的项目，绝大多数最后都在合并。</p>' },
      { h: '高频追问', html: '<ul><li><strong>拆太细有什么问题？</strong>调用链变长、延迟累加、跨服务事务和查询变多、一个需求要协调多个团队；运维上服务数翻倍，监控告警和发布流水线成本同步翻倍。</li><li><strong>为什么不能共享数据库？</strong>表结构成了隐式契约，任何一方改字段都会悄悄打断对方；共享库也没法独立扩容和独立选型，等于把最重要的耦合留在原地。</li><li><strong>按表拆行不行？</strong>不行。按表拆得到的是「一个服务管一张表」，业务事务横跨多张表时全是跨服务调用，粒度太细且边界不稳定。</li><li><strong>老系统怎么迁移？</strong>新老并行，把流量一小块一小块切到新服务，切完删旧代码（绞杀者思路），不要一次性重写。</li></ul>' },
      { h: '易错点', html: '<ul><li>按技术分层拆（controller 服务、dao 服务），这是最典型的错误答案。</li><li>只拆代码不拆库，或者「逻辑上私有、实际还能直连」。</li><li>认为拆得越细越「微」，忽略调用链和运维成本。</li><li>把「一个服务一个库」理解成必须一人一台数据库服务器，忽略了 schema 级隔离这一档。</li><li>答不出跨服务查询和事务的落地方案，只讲拆分好处。</li></ul>' }
    ],
    sourceHints: [
      { title: 'JavaGuide 面试突击版 - 微服务面试题总结', url: 'https://interview.javaguide.cn/distributed-system/microservices-interview-questions.html', note: '把「服务是否围绕业务边界拆分、数据和接口边界是否清晰」作为判断真伪微服务的标准' },
      { title: 'CSDN - 微服务架构面试高频问题应答手册', url: 'https://devpress.csdn.net/awstech/6a9259943bda720d4b36d918.html', note: '把「如何拆分、拆太细有什么问题、为什么要避免共享数据库」列为拆分类必问题' }
    ],
    refs: [
      { title: 'microservices.io - Pattern: Database per service', url: 'https://microservices.io/patterns/data/database-per-service.html', supports: '每个服务的数据私有、只能通过 API 访问、事务只涉及自己的库；三档隔离粒度（私有表 / 一个服务一个 schema / 一个服务一个库）；建议用独立数据库账号和 grants 建立强制壁垒；跨服务事务用 Saga，跨服务查询用 API 组合或 CQRS；分布式事务因 CAP 最好避免' },
      { title: 'Martin Fowler - Microservices（Bounded Context 一节）', url: 'https://martinfowler.com/articles/microservices.html', supports: '去中心化数据管理落到概念模型上即 DDD 的限界上下文；服务围绕业务能力构建' }
    ]
  },
  {
    id: 'microservices-cascading-failure',
    title: '什么是服务雪崩？应该怎么防？',
    category: '微服务',
    date: '2026-12-02',
    time: '20:45',
    read: 8,
    hot: true,
    tags: ['服务雪崩', '超时', '重试', '隔离', 'SRE'],
    summary: '下游变慢占满上游线程，故障沿调用链逐级放大。防线是超时、限流重试、熔断、隔离、降级组合，核心是超时必须有、重试必须受限。',
    sections: [
      { h: '30 秒速答', html: '<p>雪崩是<strong>下游变慢或挂掉，把上游的线程、连接池占满</strong>，故障沿调用链逐级向上扩散，最后整条链路不可用。</p><p>防线是六件事的组合：<strong>超时</strong>（不无限等）、<strong>重试</strong>（要有次数上限和退避）、<strong>熔断</strong>（持续失败就快速失败）、<strong>限流</strong>（守住容量边界）、<strong>隔离</strong>（线程池/信号量，防扩散）、<strong>降级</strong>（给兜底结果）。</p><p>最关键的两条：<strong>超时必须有</strong>，<strong>重试必须受限</strong>。没有超时的重试只会把流量放大，把「一个服务慢」变成「全站崩」。</p>' },
      { h: '雪崩是怎么一步步发生的', html: '<p>不用背定义，把链路推一遍就懂了。A 调 B，B 调 C：</p><ul><li>C 因为慢 SQL 或 GC 变慢，响应从 50ms 涨到 3s。</li><li>B 处理每个请求都要占一个线程等 C，Tomcat 线程池 200 个很快被占满。</li><li>B 的线程满了，新请求开始排队，B 自身的响应时间也被拖到几秒。</li><li>A 调 B 开始超时，A 的线程同样被占满，A 也开始排队。</li><li>用户重试、网关重试、前端重试一起涌进来，流量翻几倍，B 和 C 更慢。</li></ul><p>Azure 架构中心对这个过程的描述很准确：超时策略<strong>能防止无限等待，但在超时到期前会阻塞并发请求</strong>，这些被阻塞的请求持有内存、线程、数据库连接等关键资源，<strong>资源耗尽会拖垮系统里其他本来无关的部分</strong>。</p><p>注意最后一句：雪崩的杀伤力不在于「慢」，而在于<strong>把本来健康的模块也拖下水</strong>。</p>' },
      { h: '六道防线各防哪一步', html: '<ul><li><strong>超时</strong>：防「无限等待」。必须有，而且内层超时要小于外层剩余预算，否则外层已经放弃了内层还在占资源。</li><li><strong>重试</strong>：只防「瞬时抖动」（网络闪断、主从切换）。必须配次数上限、随机指数退避和 jitter。</li><li><strong>熔断</strong>：防「持续失败」。下游已经明显不行了，就别再往上压请求，直接快速失败。</li><li><strong>限流</strong>：防「容量击穿」。按自身或下游的容量设阈值，超出就拒。</li><li><strong>隔离</strong>：防「故障扩散」。不同下游用不同线程池或信号量，一个下游卡死不影响其他下游。</li><li><strong>降级</strong>：不是防故障，是<strong>故障发生后的体验兜底</strong>：返回缓存值、默认值，或砍掉非核心逻辑。</li></ul><p>这六件事必须组合。只有熔断没有降级，用户拿到的还是报错；只有降级没有熔断，请求照样打过去；只有重试没有超时，等于主动加压。</p>' },
      { h: '重试为什么会把系统压死：一个官方算式', html: '<p>Google SRE 手册里有一段经典推演：后端容量 10000 QPS，前端以 10100 QPS 调用，超出的 100 QPS 被拒；这 100 个失败请求每秒重试一次，于是后端收到 10200 QPS、其中 200 个失败；下一秒重试量涨到 300……<strong>重试自己把过载越推越高，直到后端崩溃</strong>，崩溃后它承载的流量又被分摊到剩余实例，继续压垮别人。</p><p>更狠的是多层叠加。官方原话的意思是：如果数据库、后端、前端、JS 四层各重试 3 次（也就是 4 次尝试），<strong>一次用户操作最多会在数据库上产生 64 次尝试（4³）</strong>。所以重试不能每层都随手加。</p><p>官方给的三条硬约束，可以直接背：<strong>永远用随机指数退避</strong>（否则一次网络抖动会让重试在同一时刻成堆触发，自我放大）；<strong>限制每个请求的重试次数</strong>；<strong>考虑进程级的重试预算</strong>（官方举例：每分钟只允许 60 次重试，超了就失败）。</p>' },
      { h: '超时和隔离怎么定参数', html: '<p>这几条是工程实践，没有官方标准答案，但面试常问「你超时设多少」：</p><ul><li><strong>超时按 P99 定，不按平均值</strong>。比如下游 P99 是 200ms，超时设 300～500ms；设成 5s 等于允许它拖死你。</li><li><strong>整条请求要有总预算</strong>，再逐层分配，内层超时必然小于外层剩余时间。这条是超时体系能成立的前提。</li><li><strong>线程池隔离 vs 信号量隔离</strong>：线程池隔离彻底（下游卡死只卡自己的池），代价是线程上下文切换和额外内存；信号量隔离轻量，但调用线程还是被占着，挡不住慢调用。所以信号量适合「内部很快、只是偶尔失败」的依赖。</li><li><strong>连接池、队列也要设上限</strong>。无界队列会把「服务崩溃」变成「服务 OOM 后崩溃」，还多了一段极慢的劣化期。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>熔断和重试能一起用吗？</strong>能，而且推荐「通过熔断器去重试」。但 Azure 明确提醒：重试逻辑要能识别熔断器抛出的异常，一旦熔断器表示不是瞬时故障，就<strong>立刻停止重试</strong>。</li><li><strong>为什么加了熔断还是会雪崩？</strong>常见三种原因：熔断只包了一部分调用（漏了异步线程或消息消费）；熔断阈值太松、统计窗口太长；下游恢复瞬间被堆积的请求二次打挂——所以需要半开状态限流探测。</li><li><strong>非幂等操作能重试吗？</strong>默认不能。下单、扣款这类要么做成幂等（唯一键、状态机），要么不自动重试，靠人工或对账补偿。</li><li><strong>服务网格能替代应用层治理吗？</strong>能接管超时、重试、熔断、mTLS 这类通用能力，但业务级降级（返回什么兜底数据）仍在应用里。网格解决的是「基础设施层」，不是「业务语义层」。</li></ul>' },
      { h: '易错点', html: '<ul><li>只答「加熔断降级」。雪崩题的标准答案必须是「超时 + 重试约束 + 熔断 + 限流 + 隔离 + 降级」的组合。</li><li>忘了超时。没有超时，熔断都救不了你，因为请求根本不会快速失败。</li><li>多层重试叠加，还觉得自己「提高了可用性」。</li><li>降级逻辑本身又去调下游，等于没降级。</li><li>把「限流」和「熔断」混为一谈——限流看的是自己的容量，熔断看的是下游的健康。</li></ul>' }
    ],
    sourceHints: [
      { title: 'JavaGuide 面试突击版 - 微服务面试题总结（超时、重试、熔断、限流、隔离）', url: 'https://interview.javaguide.cn/distributed-system/microservices-interview-questions.html', note: '把五种容错手段各自解决什么问题列成对照，并强调必须组合设计、多层重试会产生重试风暴' },
      { title: '腾讯云开发者社区 - 分布式系统流量治理：从网关到熔断降级', url: 'https://cloud.tencent.com/developer/article/2595542', note: '以秒杀场景说明雪崩防护的限流、熔断、隔离组合，属于题源线索' }
    ],
    refs: [
      { title: 'Microsoft Azure Architecture Center - Circuit Breaker pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker', supports: '超时到期前会阻塞并发请求、被阻塞请求持有内存线程连接、资源耗尽会拖垮无关部分；熔断器三态与转换条件；打开时可返回默认值；重试与熔断目的不同，重试需感知熔断异常并停止' },
      { title: 'Google SRE Book - Addressing Cascading Failures', url: 'https://sre.google/sre-book/addressing-cascading-failures/', supports: '重试把 100 QPS 的失败放大到 200、300 直至后端崩溃的推演；四层各重试 3 次会让一次用户操作在数据库产生 64 次尝试（4³）；永远用随机指数退避、限制每请求重试次数、设置进程级重试预算（如每分钟 60 次）；负载削减与优雅降级的定义' }
    ]
  },
  {
    id: 'microservices-circuit-breaker',
    title: '熔断、降级、限流有什么区别？熔断器是怎么工作的？',
    category: '微服务',
    date: '2026-12-02',
    time: '20:40',
    read: 7,
    hot: true,
    tags: ['熔断', '降级', '限流', 'Sentinel', 'Hystrix'],
    summary: '限流管入口速率，熔断管下游健康，降级管失败后的兜底。熔断器三态：Closed 统计、Open 拒绝、Half-Open 探测。',
    sections: [
      { h: '30 秒速答', html: '<p>三个词位置不同、目的不同，不能互替：</p><ul><li><strong>限流</strong>：按自己的容量设阈值，超过就拒绝，管的是<strong>入口速率</strong>。</li><li><strong>熔断</strong>：下游持续失败时<strong>快速失败、不再调用</strong>，管的是<strong>下游健康</strong>。</li><li><strong>降级</strong>：失败已经发生后<strong>返回兜底结果</strong>（缓存值、默认值、简化逻辑），管的是<strong>用户体验</strong>。</li></ul><p>熔断器三态：<strong>Closed</strong> 正常放行并统计失败；失败数超阈值转 <strong>Open</strong>，请求直接失败；计时器到期转 <strong>Half-Open</strong>，放少量请求探测；探测成功回 Closed 并清计数，任一失败立即回 Open 并重启计时器。</p>' },
      { h: '为什么三者必须分开说', html: '<p>面试里最常见的扣分点是把熔断说成限流。两者的判断输入完全不同：</p><ul><li>限流看的是<strong>我自己的负载</strong>（QPS、并发线程数、系统 CPU），我扛不住就拒，跟下游健康无关。</li><li>熔断看的是<strong>下游的错误率和响应时间</strong>，我自己很闲，但下游挂了，也要拒。</li></ul><p>降级更不一样，它是一种<strong>处理方式</strong>而不是一种触发条件。熔断了要降级、限流了要降级、超时了也要降级——降级是「接下来给用户什么」的答案。</p><p>所以正确的表述是：<strong>熔断/限流/超时是触发条件，降级是兜底动作</strong>。把降级和熔断并列成两种「机制」，逻辑上就错了。</p>' },
      { h: '熔断器的三个状态与判定', html: '<p>Azure 架构中心的描述可以直接对应到实现：</p><ul><li><strong>Closed</strong>：请求正常路由到下游，代理维护最近失败计数。失败数在给定时间窗内超过阈值就转 Open，并启动计时器。<strong>失败计数器是基于时间的，会周期性自动重置</strong>——这样偶发失败不会累积到熔断。</li><li><strong>Open</strong>：请求立即失败并返回异常，不再调用下游。这段时间是留给下游恢复的。</li><li><strong>Half-Open</strong>：允许<strong>少量</strong>请求通过。成功则认为故障已修复，转回 Closed 并重置失败计数；任一请求失败则立刻回到 Open 并重启计时器。</li></ul><p>Half-Open 的存在理由官方说得很清楚：<strong>防止恢复中的服务被突然的请求洪水打垮</strong>。服务刚恢复时只能承受有限流量，一放全量就会二次超时、二次熔断。</p>' },
      { h: 'Sentinel 的三种熔断策略（1.8 之后变了）', html: '<p>这里有个时效性问题：网上大量资料还在讲「平均 RT 连续 N 次超过阈值」这种老策略。Sentinel 官方文档明确写着，<strong>1.8.0 对熔断降级做了全新改进</strong>，现在的策略是三种：</p><ul><li><strong>慢调用比例</strong>：设一个最大允许 RT，超过即记为慢调用；统计窗口内请求数超过最小请求数、且慢调用比例超阈值就熔断。熔断时长后进入 HALF-OPEN，<strong>下一个请求的 RT 小于阈值就结束熔断</strong>，否则继续熔断。</li><li><strong>异常比例</strong>：窗口内请求数够多、异常比例超阈值就熔断，阈值范围 0.0～1.0。</li><li><strong>异常数</strong>：窗口内异常数超阈值就熔断。</li></ul><p>几个默认值可以背：<code>minRequestAmount</code> 默认 <strong>5</strong>（请求数不到这个值，异常率再高也不熔断），<code>statIntervalMs</code> 默认 <strong>1000ms</strong>。</p><p>还有一个容易忽略的点：<strong>异常降级只针对业务异常</strong>，对 Sentinel 自己的 <code>BlockException</code> 不生效——否则限流触发的异常会把熔断也点着，形成连环误判。</p>' },
      { h: 'Hystrix 和 Sentinel 的本质差异', html: '<p>不是「新老工具」这么简单，两者的模型不同：</p><ul><li><strong>Hystrix</strong> 的核心是<strong>命令模式 + 舱壁隔离</strong>：把每次调用封装成命令，默认每个依赖一个独立线程池。下游慢只卡自己的池，隔离彻底；代价是线程上下文切换开销，而且要为每个依赖预估线程池大小。Hystrix 已停止开发，新项目不该再选。</li><li><strong>Sentinel</strong> 的核心是<strong>资源 + 滑动窗口统计 + 规则</strong>：不强制隔离，靠 QPS/线程数限流、慢调用比例熔断、系统自适应保护来做流量治理，规则可以动态推送。</li></ul><p>选型上一句话：老系统已经在 Hystrix 上、且只需要基础熔断，可以不动；新项目、需要热点参数限流或集群流控，选 Sentinel 或 Resilience4j。</p>' },
      { h: '高频追问', html: '<ul><li><strong>熔断阈值怎么定？</strong>先看历史数据：错误率阈值一般 50% 上下，慢调用 RT 取下游 P99 的 1.5～2 倍，统计窗口 10～60 秒，最小请求数别太小（否则一个请求失败就熔断）。</li><li><strong>熔断后一直不恢复怎么办？</strong>Half-Open 就是为此设计的：定时放一个探测请求。如果探测一直失败，说明下游确实没恢复，继续熔断是对的。</li><li><strong>熔断打开时返回什么？</strong>三种：默认值（推荐位为空）、缓存值（商品详情用旧快照）、降级页/提示。不要返回 null 让上游 NPE。</li><li><strong>限流放网关还是放服务内？</strong>都要。网关做粗粒度全局限流（防刷、防爬），服务内做细粒度保护（自己的线程池和 DB 容量）。只在网关限流，等于假设所有服务容量相同。</li><li><strong>Sentinel 和 Hystrix 能对比性能吗？</strong>能比，但「Sentinel 比 Hystrix 快多少」这类数字来自压测环境，换个场景就变，面试别背具体数值。</li></ul>' },
      { h: '易错点', html: '<ul><li>把熔断当限流：说「QPS 超过 1000 就熔断」，这是限流。</li><li>说「降级就是返回 null / 抛异常」，那叫失败，不叫降级。</li><li>把熔断和降级并列成两种机制，讲不清谁是触发、谁是动作。</li><li>Sentinel 还答「RT 连续 N 次」的老策略，1.8 之后已改为慢调用比例。</li><li>新项目还推荐 Hystrix（已停更），或者不知道 Resilience4j 是它的替代品。</li><li>忘了熔断器是<strong>按下游依赖（资源）</strong>维度的，不是按接口或按用户维度。</li></ul>' }
    ],
    sourceHints: [
      { title: 'CSDN - Spring Cloud 微服务面试高频题', url: 'https://blog.csdn.net/J_liaty/article/details/158349278', note: '把「什么是熔断、什么是降级」「Sentinel 核心概念与限流规则」「Sentinel 与 Resilience4j 对比」列为高频题' },
      { title: '面试鸭 - Spring Cloud 基本组件有哪些', url: 'https://www.mianshiya.com/commentAll/1888868004603629569', note: '把熔断降级组件（Hystrix 已停更、Resilience4j、Sentinel）作为 Spring Cloud 组件表的必答一项' }
    ],
    refs: [
      { title: 'Microsoft Azure Architecture Center - Circuit Breaker pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker', supports: 'Closed/Open/Half-Open 三态定义与转换；失败计数器按时间窗自动重置；Half-Open 防止恢复中的服务被请求洪水打垮；打开状态可返回有意义的默认值而不是抛异常' },
      { title: 'Sentinel 官方文档 - 熔断降级', url: 'https://sentinelguard.io/zh-cn/docs/circuit-breaking.html', supports: '1.8.0 起熔断策略改为慢调用比例/异常比例/异常数三种；HALF-OPEN 探测与结束条件；minRequestAmount 默认 5、statIntervalMs 默认 1000ms；异常降级仅针对业务异常，对 BlockException 不生效；熔断通常在调用端配置' },
      { title: 'Sentinel 官方文档 - 流量控制', url: 'https://sentinelguard.io/zh-cn/docs/flow-control.html', supports: '限流按 QPS 或并发线程数统计，与熔断基于下游错误率的判定维度不同' }
    ]
  },
  {
    id: 'microservices-registry-discovery',
    title: '服务注册与发现的原理？Nacos 和 Eureka 有什么区别？',
    category: '微服务',
    date: '2026-12-02',
    time: '20:35',
    read: 7,
    hot: true,
    tags: ['注册中心', 'Nacos', 'Eureka', 'CAP'],
    summary: '注册是服务启动时上报地址并心跳续约，发现是消费者按服务名拉实例列表并本地缓存。Nacos 可选 AP/CP，Eureka 是 AP 且有自我保护。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>注册</strong>：服务启动时把自己的服务名、IP、端口写到注册中心，之后定期<strong>心跳续约</strong>；心跳断了就被剔除。<strong>发现</strong>：消费者不写死 IP，按服务名向注册中心拉取实例列表，<strong>缓存在本地</strong>，调用时自己选一个。</p><p>两种模型：<strong>客户端发现</strong>（消费者自己拉列表、自己做负载均衡，Eureka/Nacos 是这种）和<strong>服务端发现</strong>（消费者只认识一个网关或负载均衡器，由它转发，Nginx + Consul 是这种）。</p><p>Nacos 和 Eureka 最本质的差别：<strong>Nacos 支持 AP 和 CP 两种模式并按实例类型自动选</strong>（临时实例走 AP 的 Distro 协议，持久实例走 CP 的 JRaft），还内置配置中心；Eureka 只有 AP，靠客户端心跳，且带自我保护模式。</p>' },
      { h: '四个动作，一个都不能少', html: '<p>把注册中心拆开看只有四件事，答题时按这个顺序说最清楚：</p><ul><li><strong>注册</strong>：启动时上报服务名、IP、端口、权重、元数据（版本、机房、灰度标签）。</li><li><strong>健康检查 / 续约</strong>：临时实例靠<strong>客户端定时心跳</strong>，持久实例靠<strong>服务端主动探测</strong>（TCP、HTTP、MySQL 等）。检查不通过的实例不再返回给调用方。</li><li><strong>订阅与推送</strong>：消费者首次拉全量，之后靠注册中心的变更推送或定时轮询更新。</li><li><strong>本地缓存</strong>：消费者把实例列表存在本地，注册中心短暂不可用时还能继续调用。这一条是「注册中心挂了会不会全站挂」的答案。</li></ul><p>还有一个常被忽略的能力：Nacos 的<strong>健康保护阈值</strong>。当健康实例占比低于这个阈值时，注册中心会把不健康的实例也返回——宁可分一点流量给可疑实例，也不让剩下那几台健康实例被压垮。这是注册中心层面自带的防雪崩设计。</p>' },
      { h: 'Nacos 的 AP/CP 不是二选一，是按数据类型选', html: '<p>这一点答对的人不多。Nacos 官方把一致性模型按<strong>实例类型</strong>分开：</p><ul><li><strong>临时实例（ephemeral，默认）</strong>：客户端注册后要靠心跳续约，数据存内存，走自研的 <strong>Distro 协议</strong>（AP，最终一致）。选 AP 的理由是注册中心首先得可用——网络分区时哪怕列表稍旧，能返回可用实例就比拒绝服务强。</li><li><strong>持久实例（persistent）</strong>：不需要心跳，不会被自动摘除，实例宕机只标记为不健康，走 <strong>JRaft</strong>（CP，强一致）。适合数据库、MQ 这类基础设施的登记。</li></ul><p>为什么注册中心默认选 AP？因为<strong>可用性优先</strong>：分区时还能返回一份可能稍旧的实例列表，调用方大概率仍能成功；而 CP 要求集群过半节点可用才能工作，分区时直接拒绝服务。</p>' },
      { h: 'Eureka 的自我保护不是 bug', html: '<p>Eureka 官方 wiki 写得很清楚：如果检测到<strong>大量已注册客户端以非优雅方式断开连接、同时待剔除</strong>，就会进入自我保护模式。<strong>默认开启，阈值是当前注册表的 15%</strong>——超过 15% 的实例在心跳失败后待剔除，就进入保护。</p><p>进入保护后，Eureka <strong>停止剔除所有实例</strong>，直到心跳数回到阈值以上，或者手动关掉保护（<code>eureka.enableSelfPreservation=false</code>，阈值对应 <code>eureka.renewalPercentThreshold</code>）。</p><p>设计动机原文说得很直白：<strong>避免灾难性网络事件把注册表数据清空，再传播给所有客户端</strong>。所以看到「Eureka 上有一堆下线实例还在」，第一反应不该是「有 bug」，而是「是不是触发了自我保护、网络是不是有问题」。</p>' },
      { h: 'Nacos 与 Eureka 逐项对比', html: '<ul><li><strong>一致性模型</strong>：Eureka 只有 AP；Nacos 临时实例 AP（Distro）、持久实例 CP（JRaft）。</li><li><strong>健康检查</strong>：Eureka 靠客户端心跳续约；Nacos 临时实例心跳、持久实例支持 TCP/HTTP/MySQL 等多种服务端探测。</li><li><strong>配置中心</strong>：Eureka 不带，要另配 Spring Cloud Config；Nacos 内置配置管理并支持动态刷新，这是它被大量采用的主因。</li><li><strong>自我保护</strong>：Eureka 有；Nacos 没有同名机制，但有健康保护阈值，思路相近。</li><li><strong>社区状态</strong>：Eureka 处于维护状态；Nacos 持续演进，是 Spring Cloud Alibaba 的核心组件。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>服务下线后，消费者多久能感知？</strong>取决于三段延迟之和：心跳超时时间 + 注册中心剔除周期 + 消费者本地缓存刷新周期。所以是「秒级到几十秒」，不是实时。要更快就得靠主动通知（发版前先调下线接口）。</li><li><strong>注册中心整个挂了会怎样？</strong>已启动的服务还能继续调——消费者有本地缓存，只是新实例上线/下线感知不到。真正致命的是「新服务起不来」和「缓存在重启后丢失」。</li><li><strong>为什么消费者要缓存实例列表？</strong>一是减少注册中心压力（否则每次调用都查一次），二是容灾。缓存通常还要配一个「列表为空时不清空」的保护。</li><li><strong>临时实例和持久实例怎么选？</strong>业务微服务用临时实例（进程没了就该摘掉）；数据库、MQ 这类要人工确认下线的用持久实例。</li><li><strong>注册中心要不要做鉴权？</strong>要。内网也不安全，未鉴权的注册中心等于把服务拓扑和地址公开，还能被恶意注册顶掉流量。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 Eureka 的自我保护说成 bug 或缺陷，它是有意设计。</li><li>说「Nacos 是 AP 的」或「Nacos 是 CP 的」，正确说法是按实例类型和场景选。</li><li>忘了消费者本地缓存，得出「注册中心挂了就全站不可用」的错误结论。</li><li>把服务端发现和客户端发现讲反：Eureka/Nacos 客户端自己拉列表属于客户端发现。</li><li>认为心跳间隔越短越好，忽略频繁心跳带来的注册中心压力和网络开销。</li></ul>' }
    ],
    sourceHints: [
      { title: '面试鸭 - Spring Cloud 基本组件（Eureka 和 Nacos 有什么区别）', url: 'https://www.mianshiya.com/commentAll/1888868004603629569', note: '把 CAP 模型、健康检查、配置中心、自我保护作为 Nacos/Eureka 对比的固定四列' },
      { title: 'CSDN - Spring Cloud 微服务面试高频题', url: 'https://blog.csdn.net/J_liaty/article/details/158349278', note: '把「服务注册与发现」「Nacos、Eureka、Consul 对比」「服务下线消费者如何感知」列为注册中心必问' }
    ],
    refs: [
      { title: 'Nacos 官方文档 - 概念', url: 'https://nacos.io/docs/latest/concepts/', supports: '服务注册中心、服务发现、实例、权重、健康检查的定义；健康检查不通过的实例不返回给调用方；健康保护阈值在健康实例占比过低时也返回不健康实例，避免剩余健康实例被压垮形成雪崩；配置快照用于注册中心不可用时的本地容灾' },
      { title: 'Netflix Eureka Wiki - Server Self Preservation Mode', url: 'https://github.com/Netflix/eureka/wiki/Server-Self-Preservation-Mode', supports: '连续 3 次心跳失败视为非优雅终止；超过注册表 15% 实例处于待剔除状态时开启自我保护；保护期间停止剔除所有实例；默认开启；eureka.enableSelfPreservation 与 eureka.renewalPercentThreshold 配置项；目的是避免灾难性网络事件清空注册表' },
      { title: 'Nacos 官方博客 - Nacos 的 Distro 一致性协议', url: 'https://nacos.io/blog/nacos-distro-mechanism', supports: '临时实例走 AP（Distro 最终一致、客户端心跳续约），持久实例走 CP（JRaft 强一致、不需心跳、宕机只标记不健康）；CP 需要过半节点可用才能工作' }
    ]
  },
  {
    id: 'microservices-gateway',
    title: '网关的作用是什么？Spring Cloud Gateway 的工作原理？',
    category: '微服务',
    date: '2026-12-02',
    time: '20:30',
    read: 7,
    hot: true,
    tags: ['API网关', 'Spring Cloud Gateway', '断言', '过滤器'],
    summary: '网关是外部流量的统一入口，收敛路由、鉴权、限流等横切关注点。Gateway 三件套：Route、Predicate、Filter，请求先匹配断言再走过滤器链。',
    sections: [
      { h: '30 秒速答', html: '<p>网关是<strong>所有外部请求的统一入口</strong>，把路由转发、鉴权、限流、协议适配、灰度、日志这些<strong>横切关注点</strong>从各个服务里收到一处。客户端只需要知道网关地址，不需要知道服务拓扑。</p><p>Spring Cloud Gateway 三个核心概念：<strong>Route</strong>（一个 id + 目标 URI + 一组断言 + 一组过滤器）、<strong>Predicate</strong>（匹配条件，如 Path、Header、Method）、<strong>Filter</strong>（在转发前后改请求和响应）。</p><p>处理流程：请求进来 → <strong>Handler Mapping 用断言匹配路由</strong> → 走该路由的过滤器链执行前置逻辑 → 代理转发到下游服务 → 响应回来再走过滤器后置逻辑。</p>' },
      { h: '为什么必须有网关', html: '<p>没有网关时，每个服务都要各自实现鉴权、限流、跨域、日志、灰度，改一次规范要改 N 个服务；客户端还要维护一堆服务地址，服务一扩缩容客户端就崩。网关把这些问题收敛成一处：</p><ul><li><strong>路由与解耦</strong>：客户端只认 <code>/api/order/**</code> 这种路径，后端怎么拆、怎么扩缩容、换什么域名，客户端无感。</li><li><strong>统一鉴权</strong>：令牌校验、权限判断在入口做一次，内部服务只信任网关透传的身份信息。</li><li><strong>统一限流与防刷</strong>：在入口挡住明显异常流量，保护后面所有服务。</li><li><strong>灰度与灰度路由</strong>：按 Header、用户 ID、权重把流量导到新版本，不用改服务。</li><li><strong>协议与报文适配</strong>：外部 HTTPS/JSON 转内部协议，响应裁剪、字段脱敏。</li></ul>' },
      { h: '三个概念到底是什么关系', html: '<p>官方定义很简洁，但三个词容易被答混：</p><ul><li><strong>Route（路由）</strong>：网关的基本构建块，由 <strong>ID、目标 URI、一组断言、一组过滤器</strong> 组成。<strong>断言聚合结果为真，这个路由才算匹配</strong>。</li><li><strong>Predicate（断言）</strong>：本质是一个返回布尔值的判断函数，输入是请求（WebFlux 版是 <code>ServerWebExchange</code>），可以匹配路径、方法、Header、Query、Cookie、Host、时间、权重等。可以多个断言用 and 组合。</li><li><strong>Filter（过滤器）</strong>：在<strong>转发下游之前或之后</strong>修改请求和响应。分两种：<strong>GatewayFilter</strong> 只作用于某个路由，<strong>GlobalFilter</strong> 作用于所有路由；两者会被合并成一条链，按 order 排序执行。</li></ul><p>一句话记：<strong>断言决定「去哪个路由」，过滤器决定「路上改什么」</strong>。</p>' },
      { h: '完整请求流程', html: '<p>Spring 官方博客给的六步，按这个顺序背最稳：</p><ul><li>客户端向网关发起请求。</li><li>网关定义了多条路由，每条路由带若干断言，<strong>用断言把请求匹配到某条路由</strong>（比如按 URL 路径段或 HTTP 方法匹配）。</li><li>匹配成功后，<strong>依次执行该路由上所有过滤器的前置逻辑</strong>（加参数、加 Header、校验）。</li><li><strong>代理过滤器把请求转发到被代理的服务</strong>。</li><li>服务执行并返回响应。</li><li>网关收到响应，<strong>再依次执行各过滤器的后置逻辑</strong>（删掉不想暴露的响应头等），最后返回客户端。</li></ul><p>实现层面，Gateway 建立在 <strong>Spring WebFlux + Reactor</strong> 之上，是非阻塞的响应式模型；这是它和 Zuul 1.x 的结构性差别——Zuul 1.x 是同步阻塞的 Servlet 模型，一个请求占一个线程，高并发下线程数就是天花板。Netflix 官方把 Zuul 2 的这次改造称为「通往异步非阻塞系统」之路，也从侧面印证了 Zuul 1 的阻塞性质。</p>' },
      { h: '场景与取舍', html: '<ul><li><strong>网关要不要做业务聚合？</strong>不要。把多个服务的返回拼装（BFF 那种）放在网关，会让网关变成最不敢改、最难测、最容易成为瓶颈的巨石。要聚合就单独做 BFF 层。</li><li><strong>动态路由怎么做？</strong>路由规则不要只写死在配置文件里。可以放到配置中心或用 <code>RouteDefinitionRepository</code> 从数据库读，配合刷新机制做到不重启就改路由。</li><li><strong>网关自己做限流还是交给服务？</strong>两层都要。网关按 IP、按 API 做粗粒度防刷；服务内部按自身容量做细粒度保护。只在网关限流等于假设所有服务容量一样。</li><li><strong>网关会不会成为单点？</strong>会，所以要无状态部署多实例 + 前面挂 SLB，并且网关里<strong>不能有本地会话和本地缓存</strong>，否则扩缩容和灰度都会出问题。</li><li><strong>和 Nginx 怎么分工？</strong>Nginx 做四层/七层的接入、TLS 卸载、静态资源、基础 WAF；Gateway 做业务路由、鉴权和灰度。两者不是替代关系。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>断言和过滤器有什么区别？</strong>断言只做判断，决定路由是否匹配；过滤器会改请求/响应，还能短路（不转发直接返回）。</li><li><strong>GlobalFilter 和 GatewayFilter 执行顺序怎么定？</strong>两者合并成一条链，按 <code>Ordered</code> 排序；<code>order</code> 越小越先执行前置、越晚执行后置。</li><li><strong>网关怎么传递用户身份？</strong>网关校验令牌后，把用户 ID、租户、权限放进内部 Header 或签名上下文透传给下游；<strong>下游必须校验来源</strong>，否则直接访问服务就能绕过网关。</li><li><strong>为什么网关读请求体要小心？</strong>请求体默认只能读一次，过滤器里读了要缓存（reset 或用缓存装饰器），否则下游拿不到 body。官方示例也专门提醒这会带来内存压力。</li><li><strong>网关怎么支持 WebSocket？</strong>Gateway 原生支持 ws/wss 路由，Zuul 1.x 不支持。</li></ul>' },
      { h: '易错点', html: '<ul><li>把业务逻辑塞进网关，最后网关变成不可维护的单体。</li><li>说 Gateway 基于 Servlet 阻塞模型（那是 Zuul 1.x）。</li><li>把断言和过滤器混为一谈，或者说不清 Route 由哪四部分组成。</li><li>网关做了鉴权却没把身份传给下游，或者下游不校验来源，等于留了绕过通道。</li><li>只讲「统一入口」，讲不出它收敛了哪些横切关注点、以及为什么不该做业务聚合。</li></ul>' }
    ],
    sourceHints: [
      { title: 'CSDN - Spring Cloud 微服务面试高频题（API 网关）', url: 'https://blog.csdn.net/J_liaty/article/details/158349278', note: '把「API 网关的作用」「Spring Cloud Gateway 工作原理」「网关如何实现灰度发布」列为网关必问' },
      { title: 'JavaGuide - Spring Cloud Gateway 常见问题总结', url: 'https://github.com/jaydenRobert19930117/JavaGuide/blob/main/docs/distributed-system/spring-cloud-gateway-questions.md', note: '国内流传最广的 Gateway 流程与断言/过滤器解释，用于确认追问方向' }
    ],
    refs: [
      { title: 'Spring 官方博客 - Creating a custom Spring Cloud Gateway Filter', url: 'https://spring.io/blog/2022/08/26/creating-a-custom-spring-cloud-gateway-filter', supports: '六步请求流程：客户端请求 → 断言匹配路由 → 执行过滤器前置逻辑 → 代理过滤器转发 → 服务执行 → 执行过滤器后置逻辑后返回；请求体只能读一次、读取会造成内存压力' },
      { title: 'Spring Cloud Gateway - Glossary（4.1）', url: 'https://docs.spring.io/spring-cloud-gateway/reference/4.1/spring-cloud-gateway-server-mvc/glossary.html', supports: 'Route 由 ID、目标 URI、一组断言、一组过滤器组成，断言聚合为真才匹配；Predicate 输入是请求对象；Filter 可在转发前后修改请求与响应' },
      { title: 'Spring Cloud Gateway - 项目首页', url: 'https://docs.spring.io/spring-cloud-gateway/reference/index.html', supports: 'Gateway 构建在 Spring 生态与 Project Reactor 之上，目标是路由 API 并提供安全、监控、弹性等横切关注点；提供 Server 与 ProxyExchange 两种形态' },
      { title: 'Netflix Technology Blog - Zuul 2: The Netflix Journey to Asynchronous, Non-Blocking Systems', url: 'https://netflixtechblog.com/zuul-2-the-netflix-journey-to-asynchronous-non-blocking-systems-45947377fb5c', supports: 'Netflix 官方把 Zuul 2 的演进定义为走向异步非阻塞系统，反证 Zuul 1 是同步阻塞模型' }
    ]
  },
  {
    id: 'microservices-distributed-transaction',
    title: '跨服务事务怎么保证？Seata 的 AT 模式原理是什么？',
    category: '微服务',
    date: '2026-12-02',
    time: '20:25',
    read: 8,
    hot: true,
    tags: ['分布式事务', 'Seata', 'AT模式', '全局锁', 'undo_log'],
    summary: 'AT 是自动补偿的两阶段：一阶段业务 SQL 和 undo_log 同一个本地事务提交并释放本地锁，二阶段提交异步删日志、回滚用日志生成反向 SQL。',
    sections: [
      { h: '30 秒速答', html: '<p>跨服务事务没有免费方案，主流四条路：<strong>2PC/XA</strong>（强一致但同步阻塞、协调者单点）、<strong>TCC</strong>（业务侵入，要写 Try/Confirm/Cancel 三个接口）、<strong>Saga</strong>（长事务，正向本地事务 + 反向补偿）、<strong>本地消息表 / 事务消息</strong>（最终一致，靠重试和对账兜底）。</p><p><strong>Seata AT 的定位是「不用改业务代码的自动补偿两阶段」</strong>：一阶段把<strong>业务 SQL 和 undo_log 写在同一个本地事务里提交</strong>，同时释放本地锁和连接；二阶段如果是提交，异步批量删 undo_log；如果是回滚，就用 undo_log 里的前后镜像<strong>生成反向 SQL</strong> 补偿。</p><p>一句话区别：<strong>它不靠「所有节点预提交成功」来保证原子性，而是允许已提交的节点被补偿回滚</strong>。</p>' },
      { h: '三个角色先分清', html: '<ul><li><strong>TC（Transaction Coordinator，事务协调者）</strong>：独立部署的 Seata Server，维护全局事务和分支事务的状态，负责驱动全局提交或回滚。</li><li><strong>TM（Transaction Manager，事务管理器）</strong>：在业务发起方，负责<strong>开启</strong>一个全局事务、最后<strong>发起</strong>全局提交或回滚（对应 <code>@GlobalTransactional</code>）。</li><li><strong>RM（Resource Manager，资源管理器）</strong>：在每个参与事务的服务里，管理分支事务和本地资源，负责注册分支、上报状态、执行二阶段的提交或回滚。</li></ul><p>记法：<strong>TM 决定「开始和结束」，TC 记录「进展」，RM 干「具体活」</strong>。</p>' },
      { h: '一阶段到底做了什么', html: '<p>官方文档把 AT 一阶段拆成很具体的几步，答这题能背出流程就是加分：</p><ul><li>解析 SQL：知道是 update、操作哪张表、where 条件是什么。</li><li>查出<strong>前镜像</strong>（before image）：按 where 条件定位将被修改的行。</li><li>执行真正的业务 update。</li><li>按主键查出<strong>后镜像</strong>（after image）。</li><li>把前后镜像、SQL 类型、表名等组装成回滚日志，<strong>插入 undo_log 表</strong>。</li><li>本地提交之前，先向 TC <strong>申请这条记录的全局锁</strong>。</li><li>把业务更新和 undo_log 插入放在<strong>同一个本地事务</strong>里提交，随后释放本地锁和连接。</li><li>把执行结果上报给 TC。</li></ul><p>关键点在第 7 步：<strong>业务数据和回滚日志同生共死</strong>。只要本地事务提交了，回滚日志就一定在，这是后续能补偿的前提。</p>' },
      { h: '全局锁解决的是脏写', html: '<p>为什么一阶段提交前必须拿全局锁？因为一阶段已经<strong>释放了本地锁</strong>——如果不加全局锁，另一个全局事务可以立刻改同一行，前一个事务回滚时就覆盖掉了别人的写，这就是脏写。</p><p>官方给的规则很清楚：<strong>提交本地事务前必须获得全局锁，拿不到就不应该提交</strong>；会重试多次，但有超时，超时则回滚本地事务并释放本地锁。</p><p>官方还举了一个经典死结：tx1 想全局回滚，需要拿本地锁去还原数据，但本地锁被 tx2 持有；tx2 想提交，需要拿全局锁，而全局锁在 tx1 手里。靠<strong>tx2 拿全局锁超时 → tx2 回滚并释放本地锁 → tx1 拿到本地锁完成回滚</strong>来解开。所以全局锁本质是「用等待换一致性」。</p>' },
      { h: '一个必须答对的点：AT 默认不是读已提交', html: '<p>这是 Seata 官方文档里最容易被忽略的一句：本地数据库隔离级别是读已提交或以上，但<strong>全局事务的默认隔离级别是「读未提交」</strong>。</p><p>原因很直接：一阶段就提交并释放了本地锁，别的全局事务能读到它未全局提交的数据。如果业务要求全局读已提交，Seata 的做法是给 <code>SELECT FOR UPDATE</code> 加全局锁——查询会阻塞到拿到全局锁为止，此时说明对方已经全局提交。而且为了性能，<strong>只对 <code>SELECT FOR UPDATE</code> 做代理，普通 SELECT 不管</strong>。</p><p>所以面试时被问「AT 能做到读已提交吗」，正确答法是：默认读未提交，需要读已提交就得用 <code>SELECT FOR UPDATE</code>，代价是阻塞。</p>' },
      { h: '二阶段：提交和回滚不是对称的', html: '<ul><li><strong>提交</strong>：收到 TC 的提交请求后<strong>放进工作队列，立刻返回成功</strong>，然后异步批量删除 undo_log。所以提交路径非常轻——这也是 AT 比 XA 快的主要原因：XA 的提交要等所有参与者确认。</li><li><strong>回滚</strong>：开本地事务 → 按 XID 和 Branch ID 查出 undo_log → <strong>校验后镜像与当前数据是否一致</strong>（不一致说明数据被事务外的操作改过，要走不同策略）→ 用前镜像生成反向 SQL 执行 → 提交并上报结果。</li></ul><p>校验这一步很关键：它挡的是「别人绕过 Seata 改了这行数据」。如果不校验直接反向覆盖，就把别人的修改悄悄抹掉了。</p>' },
      { h: '怎么选：AT / TCC / Saga / 消息表', html: '<ul><li><strong>AT</strong>：关系库、能建 undo_log 表、<strong>不想改业务代码</strong>。适合大多数内部业务。注意它只对支持本地 ACID 的关系库 + JDBC 访问有效。</li><li><strong>TCC</strong>：要跨异构资源（缓存、外部接口、非事务存储），或者对隔离性要求更高。<strong>代价是三个接口都要自己写，还要处理空回滚、悬挂、幂等</strong>。</li><li><strong>Saga</strong>：长流程、参与者是外部公司或遗留系统、没法提供 TCC 三接口。官方也写明它的<strong>缺点是不保证隔离性</strong>。</li><li><strong>本地消息表 / 事务消息</strong>：只需要最终一致，能接受延迟。业务和消息在同一个本地事务里落库，再异步投递 + 重试 + 对账。</li></ul><p>选型的一句话判断：<strong>能不能容忍中间态被看到</strong>。不能容忍，就别指望 AT/Saga 给你强隔离，要么用 XA，要么在业务上把中间态设计成合法状态（比如「处理中」）。</p>' },
      { h: '高频追问', html: '<ul><li><strong>AT 和 2PC 有什么区别？</strong>2PC 是数据库层的 XA，一阶段只 prepare 不提交、持有锁直到二阶段；AT 一阶段<strong>直接提交并释放本地锁</strong>，靠全局锁 + undo_log 事后补偿，所以性能好但隔离性弱。</li><li><strong>全局锁会不会成为瓶颈？</strong>会。热点行（比如库存）上的全局锁会把并发串行化，这是 AT 的主要性能代价。解决办法是业务上避免热点、拆分库存行，或者改用 TCC/消息方案。</li><li><strong>undo_log 能回滚 DDL 吗？</strong>不能。它靠前后镜像生成反向 DML，建表、改字段这类操作无法回滚。</li><li><strong>一阶段就提交了，回滚会不会冲掉别人的数据？</strong>靠全局锁 + 回滚前的镜像校验双重保护：前者阻止并发全局事务写同一行，后者发现「数据被别人改过」。</li><li><strong>Seata 需要改业务代码吗？</strong>AT 模式业务代码几乎不用改，但<strong>数据源必须被 Seata 的 DataSourceProxy 代理</strong>，否则拦截不到 SQL、也生成不了 undo_log。</li></ul>' },
      { h: '易错点', html: '<ul><li>说 AT 是强一致。它是最终一致，且默认读未提交。</li><li>说 undo_log 什么都能回滚（DDL、外部接口调用都不行）。</li><li>把 TM 和 TC 搞混，或者答不出 RM 在谁那里。</li><li>忽略全局锁，把 AT 说成「无锁高性能」。一阶段释放的是本地锁，全局锁还在。</li><li>说「用了 Seata 就不用管幂等」——回滚和重试都可能重复执行，接口仍要幂等。</li></ul>' }
    ],
    sourceHints: [
      { title: 'SpringCloud 面试备战指南 - Seata AT 模式原理', url: 'https://songfayuan.blog.csdn.net/article/details/146490653', note: '用「一阶段业务数据和 undo_log 同本地事务提交、二阶段成功删日志失败反向补偿」概括 AT，是网上最普遍的答法' },
      { title: 'CSDN - Spring Cloud 微服务面试高频题（分布式事务）', url: 'https://blog.csdn.net/J_liaty/article/details/158349278', note: '把「分布式事务为什么需要」「Seata 三种模式」「TCC 幂等」「分布式事务选型」列为必问' }
    ],
    refs: [
      { title: 'Apache Seata 官方文档 - What Is Seata（AT Mode / Work process）', url: 'https://seata.apache.org/docs/overview/what-is-seata/', supports: '一阶段 8 步流程（解析 SQL、查前镜像、执行 update、查后镜像、插 undo_log、申请全局锁、同本地事务提交、上报 TC）；二阶段提交异步批量删 undo_log、回滚按前镜像生成反向 SQL 并先校验后镜像；全局锁提交前必须获得、拿不到不提交、重试有超时；全局事务默认隔离级别为读未提交，需读已提交时对 SELECT FOR UPDATE 加全局锁；Saga 不保证隔离性；TCC 需自定义三阶段逻辑' },
      { title: 'Apache Seata 官方文档 - AT Mode', url: 'https://seata.apache.org/docs/user/mode/at/', supports: 'AT 是非侵入式方案，通过数据源代理插入回滚日志与检查全局锁；一阶段提交业务数据与回滚日志并释放本地锁和连接资源；二阶段异步提交、回滚靠一阶段日志补偿' },
      { title: 'microservices.io - Pattern: Database per service', url: 'https://microservices.io/patterns/data/database-per-service.html', supports: '跨服务事务用 Saga 实现最终一致，分布式事务因 CAP 最好避免' }
    ]
  },
  {
    id: 'microservices-openfeign',
    title: 'OpenFeign 的原理是什么？它怎么做负载均衡？',
    category: '微服务',
    date: '2026-12-02',
    time: '20:20',
    read: 6,
    hot: false,
    tags: ['OpenFeign', '声明式调用', '负载均衡', 'Spring Cloud'],
    summary: '接口 + 注解，启动时生成代理，方法调用被翻译成 HTTP 请求，服务名经负载均衡换成实例地址。本质仍是同步阻塞的 HTTP 调用。',
    sections: [
      { h: '30 秒速答', html: '<p>OpenFeign 是<strong>声明式的 HTTP 客户端</strong>：你只写一个接口加 <code>@FeignClient</code>，启动时框架扫描并<strong>为每个接口生成代理对象</strong>；调用方法时，代理把「方法 + 注解」翻译成 HTTP 请求（契约解析注解、编码器序列化参数），再把响应反序列化成返回值。</p><p>负载均衡发生在「服务名换成实例地址」这一步：注解里的 <code>value/name</code> 被用来创建一个 <strong>Spring Cloud LoadBalancer 客户端</strong>，从注册中心拿到实例列表后按策略选一个。如果注解里写了 <code>url</code>，就<strong>直接用这个地址，不走负载均衡</strong>。</p><p>要记住它的本质：<strong>写法像本地调用，实际仍是同步阻塞的 HTTP 调用</strong>，网络开销、超时、重试一个都少不了。</p>' },
      { h: '代理是怎么生成的', html: '<p>三个动作就够解释「为什么接口没有实现类也能调」：</p><ul><li><strong>扫描注册</strong>：启动时扫描带 <code>@FeignClient</code> 的接口（或 <code>@EnableFeignClients</code> 指定的包），把每个接口注册成一个 Feign 客户端定义。</li><li><strong>生成代理</strong>：为接口创建动态代理对象，代理里持有方法到「请求模板」的映射——这部分由 Feign 的 <code>Contract</code> 解析 Spring MVC 注解完成（<code>@GetMapping</code>、<code>@PathVariable</code>、<code>@RequestParam</code> 等）。</li><li><strong>调用翻译</strong>：调用方法时，代理按模板拼 URL、用编码器把参数写进 body 或 query，发 HTTP 请求，再用解码器把响应转成返回类型。</li></ul><p>所以它的核心不是「RPC 魔法」，而是<strong>注解解析 + 动态代理 + HTTP 客户端</strong>三件套。真正发请求的 Client 可以是默认实现，也可以是 Apache HttpClient 5 或 OkHttp。</p>' },
      { h: '负载均衡到底发生在哪', html: '<p>官方文档写得很明确，分三种情况：</p><ul><li><strong>注解里有 <code>url</code></strong>：直接按这个地址请求，<strong>不做负载均衡</strong>。</li><li><strong>url 在配置文件里</strong>：按配置的地址请求，同样不做负载均衡。</li><li><strong>都没有，只有 <code>name</code></strong>：<strong>按 name 做负载均衡</strong>——name 被用来创建 LoadBalancer 客户端，也从注册中心按这个 serviceId 查实例。</li></ul><p>官方还写了一句容易忽略的话：<strong>以前用 url 时 name 可以省，现在 name 是必填的</strong>。所以升级时看到「必须指定 name」的报错，就是这个原因。</p><p>类路径上有 Spring Cloud LoadBalancer 时，用的是 <code>FeignBlockingLoadBalancerClient</code>；没有就用 Feign 默认客户端（不做服务发现）。</p>' },
      { h: '熔断不是自带的，必须显式打开', html: '<p>官方原文的条件是「<strong>类路径上有 Spring Cloud CircuitBreaker，并且 <code>spring.cloud.openfeign.circuitbreaker.enabled=true</code></strong>」时，Feign 才会给所有方法包上熔断器。这个条件在源码里是 <code>@ConditionalOnProperty(havingValue = "true")</code> 且没有 <code>matchIfMissing</code>，也就是<strong>默认不开启</strong>。</p><p>打开之后，<code>@FeignClient</code> 的 <code>fallback</code> 属性才有意义：它指定的类必须在容器里注册成 Bean；需要拿到触发原因时用 <code>fallbackFactory</code>。</p><p>很多人答「Feign 自带熔断降级」，在 Spring Cloud 2020 之后是不准确的——Hystrix 被移除后，熔断能力来自外部实现（Resilience4j、Sentinel），Feign 只是把它接进来。</p>' },
      { h: '一个时效性事实：这个项目已 feature-complete', html: '<p>Spring Cloud 2022.0.0 的发布说明里明确宣布 <strong>Spring Cloud OpenFeign 进入 feature-complete 状态</strong>，之后只修 bug、偶尔合入小型社区 PR，官方<strong>建议迁移到 Spring Framework 的 HTTP Service Clients</strong>。</p><p>这不影响你现在项目里的 Feign 继续用，但面试时如果能说出「Feign 已进入维护状态，官方推荐迁移」，会明显区别于只会背用法的人。同类信号还有 Hystrix 停更、Ribbon 被 LoadBalancer 替代——<strong>Spring Cloud Netflix 那一套整体在退场</strong>。</p>' },
      { h: '场景与取舍', html: '<ul><li><strong>Feign vs RestTemplate</strong>：Feign 声明式、代码干净、天然集成负载均衡和熔断；RestTemplate 灵活但要手写 URL 和类型转换。服务间调用多就选 Feign 风格。</li><li><strong>Feign vs Dubbo/gRPC</strong>：Feign 是 HTTP + JSON，通用、易调试、跨语言友好，但序列化开销和延迟比二进制协议高；Dubbo/gRPC 性能好、支持长连接和流式，但耦合框架、调试成本高。内部高频调用可以考虑后者。</li><li><strong>超时重试配在哪一层</strong>：Feign 自己有 connectTimeout/readTimeout，LoadBalancer 有重试，网关也可能有重试。<strong>多层都配就会叠加</strong>，按 SRE 的算式会被放大成几十次。原则是只在<strong>一个</strong>合适的层重试。</li><li><strong>什么时候不该用 Feign</strong>：大文件上传下载（要读进内存）、流式响应、需要长连接或服务端推送的场景，用底层 HTTP 客户端更合适。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>Feign 和 RestTemplate 的本质区别？</strong>都是 HTTP 客户端，差别在编程模型：Feign 用接口 + 注解声明，RestTemplate 用代码拼装。</li><li><strong>Feign 怎么传 Header / Token？</strong>用 <code>RequestInterceptor</code> 统一加，比在每个方法上写 <code>@RequestHeader</code> 干净。</li><li><strong>Feign 能传文件吗？</strong>要额外的 encoder（form 编码），而且会把文件读进内存，大文件不建议。</li><li><strong>服务名解析失败报什么错？</strong>通常是找不到实例（<code>No instances available</code>）或 name 没配对，先查注册中心里服务名是否一致、实例是否健康。</li><li><strong>Feign 是 RPC 框架吗？</strong>不是。它是 HTTP 客户端封装，协议还是 HTTP/JSON，只是调用写法像 RPC。</li></ul>' },
      { h: '易错点', html: '<ul><li>说 Feign 自带熔断，不知道要显式开 <code>spring.cloud.openfeign.circuitbreaker.enabled</code>。</li><li>说 Feign 是 RPC 框架或者「比 HTTP 快」，它底层就是 HTTP。</li><li>以为写了 <code>url</code> 还会走负载均衡（实际不会）。</li><li>Feign、LoadBalancer、网关三层都配重试，制造重试风暴。</li><li>不知道 OpenFeign 已 feature-complete，还在说它是「Spring Cloud 官方推荐的调用方式」。</li></ul>' }
    ],
    sourceHints: [
      { title: 'CSDN - Spring Cloud 微服务面试高频题（服务通信）', url: 'https://blog.csdn.net/J_liaty/article/details/158349278', note: '把「OpenFeign 的原理」「Feign 超时如何配置」「负载均衡策略有哪些」列为服务通信必问' },
      { title: '面试鸭 - Spring Cloud 基本组件（声明式 HTTP 服务间调用 OpenFeign）', url: 'https://www.mianshiya.com/commentAll/1888868004603629569', note: '把 OpenFeign 定位为「声明式 HTTP 服务间调用」，与 Ribbon/LoadBalancer 的负载均衡职责分开' }
    ],
    refs: [
      { title: 'Spring Cloud OpenFeign 官方参考文档', url: 'https://docs.spring.io/spring-cloud-openfeign/reference/spring-cloud-openfeign.html', supports: '@FeignClient 的 value/name 用于创建 LoadBalancer 客户端并对应 serviceId；有 url 时不做负载均衡；name 现在是必填；类路径有 LoadBalancer 时使用 FeignBlockingLoadBalancerClient；开启 circuitbreaker.enabled 才会给方法包熔断器，fallback 需注册为 Bean；connectTimeout 与 readTimeout 的语义' },
      { title: 'Spring Cloud OpenFeign 项目首页（feature-complete 公告）', url: 'https://docs.spring.io/spring-cloud-openfeign/reference/index.html', supports: '自 Spring Cloud 2022.0.0 起项目进入 feature-complete，只修 bug 与小 PR，官方建议迁移到 Spring Framework 的 HTTP Service Clients' },
      { title: 'spring-cloud-openfeign 源码 FeignAutoConfiguration', url: 'https://github.com/spring-cloud/spring-cloud-openfeign/blob/main/spring-cloud-openfeign-core/src/main/java/org/springframework/cloud/openfeign/FeignAutoConfiguration.java', supports: '熔断 targeter 配置类的条件是 @ConditionalOnProperty(value = "spring.cloud.openfeign.circuitbreaker.enabled", havingValue = "true")，无 matchIfMissing，即默认不启用' }
    ]
  },
  {
    id: 'microservices-tracing',
    title: '微服务线上问题怎么排查？链路追踪的原理是什么？',
    category: '微服务',
    date: '2026-12-02',
    time: '20:15',
    read: 6,
    hot: false,
    tags: ['链路追踪', 'TraceId', 'Span', '可观测性'],
    summary: '每次请求分配全局唯一的 TraceId，每个环节生成 Span 记录父子关系，靠请求头透传上下文，后端按 TraceId 拼成一棵树。',
    sections: [
      { h: '30 秒速答', html: '<p>单体看一台机器的日志就够了，微服务下一次请求跨五六个服务，本地日志串不起来。链路追踪的做法是：给每次请求分配一个<strong>全局唯一的 TraceId</strong>，每个环节生成一个 <strong>Span</strong>（SpanId + parentId + 开始结束时间），通过<strong>请求头把上下文透传</strong>给下游，各服务上报后由后端按 TraceId <strong>拼成一棵树</strong>。</p><p>三个概念一句话：<strong>Trace 是一次请求的完整路径，Span 是路径上的一个工作单元，Context Propagation（上下文传播）是把它们串起来的关键</strong>。</p><p>排查问题时的顺序是：先看链路上哪一段耗时最长或报错，再下钻到那段的服务日志和指标。<strong>链路负责定位，日志负责细节，指标负责趋势</strong>，三者缺一不可。</p>' },
      { h: 'Trace 和 Span 到底是什么', html: '<p>OpenTelemetry 的定义可以直接搬：</p><ul><li><strong>Trace</strong>：一个请求在应用中的路径，回答「这次请求都经过了什么」。</li><li><strong>Span</strong>：一个工作单元或操作，是 Trace 的组成块。它包含名称、<strong>父 Span ID</strong>（根 Span 为空）、开始与结束时间、Span Context、属性、事件、状态。</li><li><strong>同一个 Trace 的所有 Span 共享同一个 <code>trace_id</code></strong>，靠 <code>parent_id</code> 表达层级。根 Span 有 trace_id 但没有 parent_id，子 Span 的 parent_id 等于父 Span 的 span_id。</li></ul><p>官方还有一句很实用的类比：每个 Span 看起来像一条结构化日志——<strong>Trace 就是一组带上下文、关联关系、层级结构的结构化日志</strong>，只不过这些日志来自不同进程、不同机器、不同机房。</p><p>Span 还有 <strong>SpanKind</strong> 之分：<code>Client</code>（发出的远程调用）、<code>Server</code>（收到的请求）、<code>Internal</code>（进程内操作）、<code>Producer</code> / <code>Consumer</code>（消息生产与消费）。这个分类决定了后端怎么拼树：<strong>Server Span 的父通常是对端的 Client Span，Consumer Span 的父一定是 Producer Span</strong>。</p>' },
      { h: '上下文传播才是分布式追踪的核心', html: '<p>OpenTelemetry 文档里有一句判断可以直接背：<strong>Context Propagation 是让分布式追踪成为可能的核心概念</strong>——有了它，Span 才能跨进程关联并组装成一条 Trace。</p><p>落到实现上就三件事：</p><ul><li><strong>注入（inject）</strong>：发起调用前，把当前 Span Context（trace_id、span_id、采样标记等）写进请求头或消息头。</li><li><strong>提取（extract）</strong>：被调方收到请求，从头部读出上下文，作为自己新建 Span 的父。</li><li><strong>透传</strong>：中间件（网关、消息队列、线程池）不能把上下文弄丢。</li></ul><p>最容易出问题的是第三点。<strong>跨线程会丢上下文</strong>：主线程创建的 Span 不会自动传到线程池里，需要显式包装任务（或让框架的装饰器帮你传）。异步编程、响应式流、消息消费都是重灾区。很多「链路断了」的排查，根因就是这里。</p>' },
      { h: '为什么要采样，怎么采', html: '<p>全量上报在流量大的系统里成本扛不住：一个请求十几个 Span，QPS 上万就是每秒十几万条记录，存储和网络都吃不消。所以生产环境必须采样。</p><p>两类策略的区别值得讲清：</p><ul><li><strong>头部采样</strong>：在请求入口就按比例决定「这条链路要不要记」，后续所有服务按上下文里的采样标记统一执行。实现简单、开销小，缺点是<strong>事先不知道这条链路会不会出错</strong>，可能把关键的慢请求采掉了。</li><li><strong>尾部采样</strong>：先把 Span 缓存在收集端，等整条链路结束后再按条件（是否有错误、是否超过阈值）决定保留。能保住异常和慢链路，代价是需要缓冲和更复杂的收集架构。</li></ul><p>实践建议：默认低比例头部采样（如 1%～10%）保证大盘有数据，同时对<strong>错误和超时强制采样</strong>，或者在收集端做尾部采样。</p>' },
      { h: '场景与取舍', html: '<ul><li><strong>埋点方式</strong>：SDK 自动埋点（对 HTTP 客户端、JDBC、消息中间件自动加 Span）覆盖广、接入快；手动埋点用于业务关键路径。全手动成本高、全自动容易产生大量噪音 Span，实际是两者结合。</li><li><strong>侵入性</strong>：SDK 方案要引依赖、改启动参数；字节码增强方案（如 SkyWalking 的 agent）无侵入但要挂 agent、升级 JDK 时偶有兼容问题。选哪个取决于团队能不能推动改代码。</li><li><strong>成本</strong>：链路数据的存储成本远高于指标。所以<strong>保留期通常比日志短</strong>，只留聚合和异常样本。</li><li><strong>和日志的关系</strong>：日志里打上 trace_id 和 span_id，才能从链路一跳跳到具体日志。这一条如果没做，链路追踪的价值会砍半。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>TraceId 怎么跨服务传？</strong>放在请求头里透传。W3C 的 Trace Context 规范定义了两个标准头：<code>traceparent</code> 携带四个字段（版本、trace-id、parent-id、trace-flags），是定长、便于快速解析的；<code>tracestate</code> 用来放厂商自定义的键值对。规范明确要求：<strong>哪怕只依赖 tracestate 里的自有信息，每个追踪工具也必须正确设置 traceparent</strong>。用标准格式的好处是跨厂商、跨语言都能接。</li><li><strong>异步和消息队列怎么串起来？</strong>生产消息时把上下文写进消息头，消费端提取后作为父 Span。注意 MQ 的「生产」和「消费」是两个 SpanKind，链路会在中间断开一次再连上，所以后端要按 Producer/Consumer 关系拼。</li><li><strong>链路里某一段没有 Span 怎么办？</strong>先确认那一段有没有接入（依赖没被自动埋点）、上下文有没有在线程池/异步回调里丢失、采样是否把它采掉了。</li><li><strong>只有 TraceId 没有链路系统，能排查吗？</strong>能，但要靠日志聚合按 TraceId 搜索，效率低很多，也看不到耗时分布。</li><li><strong>链路追踪能替代日志吗？</strong>不能。链路给的是「哪一段慢/错」，日志给的是「为什么错」，异常堆栈、业务参数都在日志里。</li></ul>' },
      { h: '易错点', html: '<ul><li>只说「加一个 TraceId 打印到日志」，讲不出 Span 的父子关系和上下文传播。</li><li>忽略跨线程和异步场景的上下文丢失，这是链路断裂最常见的原因。</li><li>认为链路追踪可以全量上报，不谈采样和成本。</li><li>把链路追踪和日志系统混为一谈，或者认为有了链路就不用看日志。</li><li>日志里不打 trace_id，导致链路和日志两张皮。</li></ul>' }
    ],
    sourceHints: [
      { title: 'CSDN - Spring Cloud 微服务面试高频题（实战场景）', url: 'https://blog.csdn.net/J_liaty/article/details/158349278', note: '把「如何排查慢接口」「链路追踪」列入实战加分题' },
      { title: 'SpringCloud 面试备战指南（Sleuth TraceId / SpanId）', url: 'https://songfayuan.blog.csdn.net/article/details/146490653', note: '用「Trace ID 全链路共享、Span ID 标识单个操作并形成树状结构」概括链路追踪，是网上主流答法' }
    ],
    refs: [
      { title: 'OpenTelemetry 官方文档 - Traces', url: 'https://opentelemetry.io/docs/concepts/signals/traces/', supports: 'Trace 是请求在应用中的路径；Span 是工作单元，包含名称、父 Span ID、起止时间、Span Context、属性、事件、状态；同一 Trace 共享 trace_id，根 Span 无 parent_id；Span 像带上下文与层级的结构化日志；SpanKind 分 Client/Server/Internal/Producer/Consumer，Server Span 的父常是远程 Client Span，Consumer 的父一定是 Producer；Context Propagation 是分布式追踪的核心' },
      { title: 'W3C Trace Context Recommendation', url: 'https://www.w3.org/TR/trace-context/', supports: '定义 traceparent 与 tracestate 两个标准 HTTP 头；traceparent 四个字段为 version、trace-id、parent-id、trace-flags，定长便于快速解析；即使只依赖自有信息也必须正确设置 traceparent；目的是解决多厂商环境下追踪链路无法关联与传播的问题' }
    ]
  },
  {
    id: 'microservices-config-center',
    title: '为什么需要配置中心？动态刷新是怎么实现的？',
    category: '微服务',
    date: '2026-12-02',
    time: '20:10',
    read: 6,
    hot: false,
    tags: ['配置中心', 'Nacos', '动态刷新', 'RefreshScope'],
    summary: '配置集中管理、按环境隔离、可回滚可审计。动态刷新靠变更通知加作用域重建：RefreshScope 的 Bean 在下次被调用时新建，占位符重新求值。',
    sections: [
      { h: '30 秒速答', html: '<p>配置中心解决四件事：<strong>集中管理</strong>（不用去每台机器改文件）、<strong>环境与租户隔离</strong>、<strong>版本与回滚</strong>、<strong>权限与审计</strong>。最直接的收益是<strong>改配置不用重启服务</strong>。</p><p>动态刷新的机制分两半：<strong>变更怎么通知到客户端</strong>（客户端监听 + 服务端在配置变化时通知），和<strong>通知到了怎么让 Bean 生效</strong>——放进 refresh 作用域的 Bean 是<strong>懒初始化的</strong>，刷新时它的实例被销毁，<strong>下一次方法调用时才用新的配置重新创建</strong>。</p><p>关键结论：<strong>只有被刷新作用域管理的 Bean 才会拿到新值</strong>，普通单例 Bean 注入的是旧值。</p>' },
      { h: '不用配置中心有什么问题', html: '<ul><li><strong>改一个参数要发版</strong>：限流阈值、开关、超时时间这类运行期参数，改一次走一遍发布流程，故障时根本来不及。</li><li><strong>配置散落</strong>：几十个服务、每个服务多环境多实例，配置文件版本不一致，出问题先怀疑「你那台是不是旧配置」。</li><li><strong>没有审计</strong>：谁在什么时候把生产库地址改了，查不到。</li><li><strong>无法灰度</strong>：想只对部分实例生效某个参数，只能手工改机器。</li></ul><p>还有一条常被忽略的：<strong>敏感配置</strong>（数据库密码、密钥）不该明文躺在代码仓库里，配置中心至少能做权限隔离和加密存储。</p>' },
      { h: 'Nacos 的三层模型', html: '<p>搞清楚寻址维度，才知道「为什么改了一个配置会影响哪些服务」：</p><ul><li><strong>Namespace（命名空间）</strong>：租户粒度的隔离，最常用于区分环境（dev / test / prod）。<strong>不同命名空间下可以有相同的 Group 和 Data ID</strong>，这是环境隔离的基础。</li><li><strong>Group（分组）</strong>：同一命名空间内再分组，默认 <code>DEFAULT_GROUP</code>。常用于区分「同一类配置的不同用途」，比如数据库配置和 MQ 配置。</li><li><strong>Data ID（配置集 ID）</strong>：一个配置文件就是一个配置集，通常按应用名或类包名命名保证唯一。</li></ul><p>所以定位一份配置是<strong>三元组</strong>：Namespace + Group + Data ID，少一个都可能读错。</p>' },
      { h: '客户端连不上配置中心还能启动吗', html: '<p>这是面试里区分「用过」和「配过」的问题。Nacos 官方给了明确机制：<strong>客户端 SDK 会在本地生成配置快照</strong>，当客户端无法连接 Nacos Server 时，<strong>可以用本地快照撑住</strong>。官方把它类比成 Git 的本地 commit，也类比成缓存，但特别说明它<strong>没有过期（expiration）的概念</strong>。</p><p>实践上有两种策略要选：</p><ul><li><strong>快速失败</strong>：拿不到远程配置就启动失败，避免用错误配置跑起来。</li><li><strong>降级启动</strong>：用本地快照或本地兜底配置启动，保证可用性。</li></ul><p>怎么选看配置的性质：数据库连接、序列化协议这类错了会写坏数据的，应该快速失败；日志级别、开关这类错了只是体验差的，可以降级启动。</p>' },
      { h: '动态刷新到底怎么生效', html: '<p>分两步看，很多人只答第一步。</p><p><strong>第一步：变更通知到客户端。</strong>客户端启动时拉取配置并注册监听，服务端在配置变更时通知客户端；客户端收到后更新 Environment 并发布环境变更事件。</p><p><strong>第二步：让 Bean 用上新值。</strong>这一步才是关键，Spring Cloud 的 <code>RefreshScope</code> 源码注释写得很清楚：<strong>它是一个允许 Bean 在运行期被动态刷新的 Scope</strong>；某个 Bean 被刷新后，<strong>下一次被访问（执行方法）时才创建新实例</strong>；生命周期回调会照常执行（先销毁回调、再初始化回调）；<strong>新实例从原始 Bean 定义创建，所以属性占位符和表达式会被重新求值</strong>。</p><p>还有两句同样重要：这个 Scope 里的<strong>所有 Bean 都是首次访问才初始化</strong>（强制懒初始化）；<code>refreshAll()</code> 的语义是<strong>销毁该作用域内所有 Bean 的当前实例，强制下次方法调用时刷新</strong>。</p><p>所以「为什么改了配置没生效」的标准答案是：那个 Bean 不在 refresh 作用域里，它注入的是启动时那份值。</p>' },
      { h: '场景与取舍', html: '<ul><li><strong>哪些配置该动态化</strong>：开关、限流阈值、超时、日志级别、灰度比例。哪些不该：数据库地址、序列化协议、线程池核心参数——这些改了要重建连接池或影响运行中的任务，动态改反而危险。</li><li><strong>@RefreshScope 的代价</strong>：Bean 变成代理、每次调用多一层；重建时会走销毁和初始化回调，如果 Bean 持有连接、线程、监听器，重建可能造成瞬时中断。对 Kafka 消费者、连接池这类组件要谨慎。</li><li><strong>配置分组粒度</strong>：按应用一个 Data ID 最省事，但任何一个小改动都会触发整个应用刷新；按模块拆分粒度细但要管理更多文件。折中做法是按「变更频率」拆。</li><li><strong>配置中心的可用性</strong>：它挂了不该导致全站挂——所以本地快照是必需项，不是可选项。</li></ul>' },
      { h: '高频追问', html: '<ul><li><strong>推还是拉？</strong>纯推要求服务端维护长连接、还得处理客户端离线；纯拉实时性差。主流实现是「客户端监听 + 服务端变更时通知」的组合。</li><li><strong>刷新是重启服务吗？</strong>不是。重启是整个进程重建；刷新只是让指定作用域的 Bean 重建。</li><li><strong>@RefreshScope 加在 @Configuration 类上会怎样？</strong>官方提醒过这是个坑：加在配置类上，并<strong>不意味着</strong>该类里定义的所有 Bean 都在 refresh 作用域里。要刷新的是 Bean，不是配置类。</li><li><strong>配置变更怎么做灰度？</strong>靠命名空间或 Group 做环境隔离只是第一步；真正的灰度要按实例维度推不同配置，通常要配合标签路由或分批推送。</li><li><strong>敏感配置怎么管？</strong>不要明文放仓库。用配置中心的加密能力或独立的密钥管理服务，并且严格控制读权限和审计。</li></ul>' },
      { h: '易错点', html: '<ul><li>以为改完配置所有 Bean 自动生效，不知道要 refresh 作用域。</li><li>把「刷新」和「重启」混为一谈。</li><li>只说客户端拉取，讲不出本地快照这个容灾机制。</li><li>把 Namespace 和 Group 的用途讲反，或者不知道定位配置要三元组。</li><li>对连接池、消费者这类有状态的 Bean 也加 @RefreshScope，造成运行期抖动。</li></ul>' }
    ],
    sourceHints: [
      { title: 'CSDN - Spring Cloud 微服务面试高频题（配置中心）', url: 'https://blog.csdn.net/J_liaty/article/details/158349278', note: '把「为什么需要配置中心」「Nacos 配置中心如何实现动态刷新」「bootstrap.yml 被废弃后怎么配」列为配置中心题' },
      { title: 'SpringCloud 面试备战指南（Config 架构原理）', url: 'https://songfayuan.blog.csdn.net/article/details/146490653', note: '用「Config Server 从 Git 拉取、客户端启动时请求并绑定 Environment、配合 @RefreshScope 动态刷新」概括配置中心，是主流答法' }
    ],
    refs: [
      { title: 'Nacos 官方文档 - 概念（命名空间 / 配置集 / 配置快照）', url: 'https://nacos.io/docs/latest/concepts/', supports: '命名空间用于租户粒度隔离，不同命名空间下可以有相同的 Group 或 Data ID；配置集 ID 通常用 Data ID 组织，未填分组时默认 DEFAULT_GROUP；配置快照是客户端本地生成的副本，连不上 Server 时可用，类似 Git 本地 commit，且没有过期概念' },
      { title: 'spring-cloud-commons 源码 RefreshScope', url: 'https://github.com/spring-cloud/spring-cloud-commons/blob/main/spring-cloud-context/src/main/java/org/springframework/cloud/context/scope/refresh/RefreshScope.java', supports: 'RefreshScope 是允许 Bean 在运行期动态刷新的 Scope；被刷新后下一次访问才创建新实例；先执行销毁回调再执行初始化回调；新实例从原始 Bean 定义创建，占位符与表达式重新求值；该作用域内 Bean 全部懒初始化；refreshAll 销毁当前实例并强制下次调用时刷新' },
      { title: 'Spring Cloud Config 官方文档 - Config Client', url: 'https://docs.spring.io/spring-cloud-config/reference/client.html', supports: '客户端启动时绑定 Config Server 并用远程属性源初始化 Environment；提供与环境变更事件（Environment change events）相关的特性' }
    ]
  },
  {
    id: 'microservices-sync-async',
    title: '服务之间该用同步调用还是异步消息？怎么选？',
    category: '微服务',
    date: '2026-12-02',
    time: '20:05',
    read: 6,
    hot: false,
    tags: ['同步调用', '异步消息', '解耦', '最终一致'],
    summary: '调用方必须立刻拿结果、要强一致就用同步；只要能接受最终一致、且要解耦削峰就用异步。核心链路同步、旁支异步是常见组合。',
    sections: [
      { h: '30 秒速答', html: '<p>判断标准只有三条：<strong>调用方是否必须立刻拿到结果</strong>、<strong>能否接受最终一致</strong>、<strong>失败语义是什么</strong>。</p><ul><li><strong>同步</strong>（HTTP/RPC）：简单、实时、能立即知道成败，但强耦合、延迟累加、下游故障直接传导给上游。</li><li><strong>异步</strong>（消息队列）：解耦、削峰、天然支持一对多和最终一致，但引入中间件和运维成本、增加延迟、要处理重复消费和顺序。</li></ul><p>最常见的落地方式是<strong>混合</strong>：核心链路同步（下单要立刻告诉用户成功失败），旁支逻辑异步（发短信、加积分、更新报表）。一句话：<strong>异步不是更高级，是把「等待」换成了「最终一致 + 复杂度」</strong>。</p>' },
      { h: '同步调用在什么时候是唯一正确解', html: '<ul><li><strong>要立即结果</strong>：用户点了「支付」，必须当场知道成功还是失败，不能过三秒再推送通知。</li><li><strong>要强一致</strong>：扣库存前必须先确认库存够，这种「先检查再动作」的逻辑没法异步。</li><li><strong>查询类</strong>：读到最新数据才能做决策，异步只会读到旧值。</li><li><strong>链路短、调用少</strong>：一个服务调一个服务，为它引入 MQ 是纯负担。</li></ul><p>同步的代价要说清：<strong>延迟是累加的</strong>，A 调 B 调 C 调 D，总耗时约等于四段之和；<strong>可用性是相乘的</strong>，每个下游 99.9%，串四个就是 99.6%。这两条是「微服务拆得越深越慢越脆」的数学原因。</p>' },
      { h: '异步消息换来了什么、付出了什么', html: '<p>换来的：</p><ul><li><strong>解耦</strong>：生产者只管发事件，不关心谁消费、有几个消费者。<strong>这对「未来会加新消费方」的场景价值最大</strong>——加一个积分服务，订单服务一行代码都不用改。</li><li><strong>削峰</strong>：突发流量先落到队列，消费端按自己的节奏处理。Azure 的队列削峰模式讲的就是这个：用队列当缓冲，把间歇性的高负载摊平。</li><li><strong>可用性隔离</strong>：下游短暂不可用，消息堆在队列里，恢复后继续消费，不会把上游拖死。</li><li><strong>一对多广播</strong>：一个「订单已创建」事件，库存、积分、风控、报表各自订阅。</li></ul><p>付出的：</p><ul><li><strong>一致性变成最终一致</strong>：中间有一段时间数据不一致，业务必须能容忍（比如「下单成功但积分晚几秒到账」）。</li><li><strong>错误处理变复杂</strong>：同步失败当场抛异常，异步失败要靠重试、死信、告警、对账。**没有对账的异步链路，等于把错误埋起来。**</li><li><strong>重复与顺序</strong>：消息系统普遍是至少一次投递，消费端必须幂等；要保序还得按业务 key 路由到同一分区并串行消费。</li><li><strong>运维成本</strong>：多一套中间件要部署、监控、扩容、演练。</li></ul>' },
      { h: '一致性怎么补：两条经典路径', html: '<p>「业务写库成功但消息没发出去」是异步方案最经典的坑，两种解法：</p><ul><li><strong>本地消息表</strong>：业务数据和「待发送消息」写在<strong>同一个本地事务</strong>里，再由后台任务或 CDC 读表投递，成功就标记。只要业务事务提交，消息就不会凭空丢；但<strong>不保证只发一次</strong>，所以消费端仍要幂等。</li><li><strong>事务消息</strong>（如 RocketMQ）：先发半消息（消费者不可见）→ 执行本地事务 → 提交或回滚 → 未确认时由 Broker 回查本地事务状态兜底。</li></ul><p>两者共同的边界要讲清：<strong>它们保证的是「消息不丢」，不是「消息不重」，也不是「消费一定成功」</strong>。重复靠消费端幂等，最终正确性靠对账。</p>' },
      { h: '场景与取舍：一个下单例子', html: '<p>同一个业务里，不同步骤该用不同方式：</p><ul><li><strong>同步</strong>：校验商品、扣库存、创建订单、返回支付链接。这些用户要立刻看到结果，且失败必须回滚。</li><li><strong>异步</strong>：发短信/推送、加积分、更新搜索索引、写数据仓库、发优惠券。晚几秒无感，失败可重试。</li></ul><p>这个划分的依据不是技术偏好，而是<strong>「这一步失败，用户能不能接受」</strong>：能接受延迟和重试的就异步，不能的就同步。</p><p>还有一个判断角度：<strong>调用方是否关心返回值</strong>。关心就必须同步；不关心（fire-and-forget）才适合异步。很多「为了解耦而异步」的设计失败，是因为调用方其实需要结果，最后又加了个回调接口，还不如同步。</p>' },
      { h: '高频追问', html: '<ul><li><strong>异步怎么保证消息不丢？</strong>生产端等确认并重试、Broker 多副本持久化、消费端处理完再 ack，缺一段都会丢。这块另有专篇讲。</li><li><strong>异步怎么保证不重复消费？</strong>MQ 普遍是至少一次，唯一正解是消费端幂等：唯一键、去重表、状态机、条件更新。</li><li><strong>异步链路怎么排查问题？</strong>靠 trace_id 透传到消息头，链路追踪把生产和消费两段连起来；再加消费延迟、堆积量、死信数量三个指标告警。</li><li><strong>事件驱动架构和微服务什么关系？</strong>事件驱动是服务间协作的一种风格（发布事件而非直接调用），能进一步降低耦合，但也让「一个业务到底经过哪些服务」更难追踪。它不是微服务的必要条件。</li><li><strong>什么时候绝不该用异步？</strong>需要强一致、需要立即返回结果、业务量很小不值得引入中间件、团队没有 MQ 运维能力。</li></ul>' },
      { h: '易错点', html: '<ul><li>认为异步一定比同步「高级」或「性能好」。异步降低的是<strong>耦合和峰值压力</strong>，单次请求的端到端延迟通常更高。</li><li>异步了却不做对账和告警，错误静默丢失。</li><li>只发事件不管消费方，事件结构一改全部消费方崩——事件契约也要版本管理。</li><li>把「用了 MQ」当成「解耦完成」，实际上消费方仍然强依赖字段含义。</li><li>核心链路也异步，用户点了没反应，最后靠前端轮询硬撑。</li></ul>' }
    ],
    sourceHints: [
      { title: 'JavaGuide 面试突击版 - 微服务面试题总结（通信方式）', url: 'https://interview.javaguide.cn/distributed-system/microservices-interview-questions.html', note: '把同步/异步通信的取舍、以及 Transactional Outbox 如何避免「库写成功但消息发送失败」列为通信类高频追问' },
      { title: 'CSDN - 微服务架构面试高频问题应答手册', url: 'https://devpress.csdn.net/awstech/6a9259943bda720d4b36d918.html', note: '把「同步通信和异步通信有什么区别、各自适用什么场景」列为服务通信类必问' }
    ],
    refs: [
      { title: 'microservices.io - Pattern: Database per service（跨服务查询与事务）', url: 'https://microservices.io/patterns/data/database-per-service.html', supports: '跨服务事务用 Saga（本地事务 + 补偿）实现最终一致；跨服务查询用 API 组合或 CQRS；分布式事务因 CAP 最好避免' },
      { title: 'Microsoft Azure Architecture Center - Queue-Based Load Leveling pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling', supports: '用队列作为生产者与消费者之间的缓冲，把间歇性的高负载摊平，避免下游被突发流量压垮' },
      { title: 'Martin Fowler - Microservices（去中心化数据管理与最终一致）', url: 'https://martinfowler.com/articles/microservices.html', supports: '微服务强调服务之间的无事务协调，明确接受一致性只到最终一致，问题通过补偿操作处理' }
    ]
  },
  {
    id: 'tcp-vs-udp-quic',
    title: 'TCP 和 UDP 怎么选？QUIC 为什么反而建立在 UDP 之上？',
    category: '网络',
    date: '2026-12-02',
    time: '22:55',
    read: 7,
    hot: true,
    tags: ['TCP', 'UDP', 'QUIC', '协议选型'],
    summary: 'TCP 买的是「可靠有序的字节流」，UDP 买的是「只做端口寻址、其余自己决定」。QUIC 选 UDP 不是因为它可靠，而是因为要把可靠性、拥塞控制和加密都搬到用户态自己做，绕开内核 TCP 的升级惰性和中间设备的僵化。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>一句话：</strong>要「送达、有序、不用自己写重传」选 TCP；要「延迟可控、能做自定义重传/多路复用」选 UDP。</p><p>QUIC 建在 UDP 上的三个理由：</p><ul><li><strong>可部署</strong>：UDP 只占端口和校验和，协议逻辑全在用户态，升级不用等操作系统内核或中间设备。</li><li><strong>能改结构</strong>：TCP 的「一条连接一个有序字节流」天生会把丢包放大成整条连接的等待，QUIC 在 UDP 上重做出「流级可靠 + 连接级拥塞控制」。</li><li><strong>加密内置</strong>：QUIC 直接把 TLS 1.3 做进传输层，首次握手 1-RTT、会话恢复 0-RTT。</li></ul><p>代价：重传、拥塞控制、路径 MTU 发现、防放大攻击这些活，全得自己实现并自己调优。</p>' },
      { h: 'TCP 与 UDP 的差别，本质是「谁负责可靠性」', html: '<p>RFC 9293 给 TCP 的定义是「可靠的、有序的字节流服务」，它的可靠性由四件事组成：用序号发现丢包、用逐段校验和发现错误、用重传纠正、用流量控制和拥塞控制防止把对端和网络压垮。注意一个细节：<strong>TCP 的确认是累积的</strong>，ACK 序号 X 表示「X 之前的字节全收到了」，不是「这一个包收到了」。</p><p>UDP 在 RFC 768 里只做两件事：端口寻址和可选的校验和。它不建连、不重传、不排序、不管拥塞。所以「UDP 快」不是因为协议本身快，而是因为它<strong>少做了事情</strong>——把可靠性、拥塞控制这些成本转移给了应用层。</p><p>把这句话记住，后面的选型就都能推出来：<strong>TCP 是「可靠性打包价」，UDP 是「可靠性自选」</strong>。</p>' },
      { h: 'QUIC 为什么反而建立在 UDP 上', html: '<p>按直觉，要可靠传输应该用 TCP 才对。QUIC 反着来，是因为 TCP 有三个改不动的地方：</p><ul><li><strong>改不动的位置</strong>：TCP 实现在内核里，一个新特性从草案到全量部署要跨很多年；大量中间设备（NAT、防火墙）还会按 TCP 的行为做假设，改动容易被误伤。放在 UDP 之上，协议就是应用层的一个库，服务端升级即可生效。</li><li><strong>改不动的结构</strong>：TCP 只有一条有序字节流，一个包丢了，后面所有数据都得等它重传。QUIC 在 UDP 上重建了「多条独立的流」，丢包只阻塞所属的那条流。</li><li><strong>分层握手</strong>：TCP 三次握手 + TLS 握手是两套状态机、两次往返。QUIC 把传输握手和 TLS 1.3 合并，首次连接 1-RTT，恢复连接 0-RTT。</li></ul><p>另外 QUIC 用 Connection ID 而不是四元组标识连接，所以手机从 Wi-Fi 切到 4G 时连接还能继续——这叫连接迁移，TCP 做不到。</p>' },
      { h: '场景与取舍：什么时候必须用 UDP', html: '<p><strong>该用 UDP 的：</strong>实时音视频和游戏（丢一帧不如等一帧）、DNS 查询（一问一答、自己实现重试更便宜）、QUIC/HTTP3，以及需要自己做多路复用和拥塞控制的场景。</p><p><strong>该用 TCP 的：</strong>绝大多数业务接口、数据库连接、文件传输、消息队列——这些场景「少一个字节都是错的」，自己实现重传不划算。</p><p><strong>取舍的关键不是「哪个快」，而是「重传延迟你能不能接受」</strong>。TCP 的重传要等 RTO（初值 1 秒，超时后翻倍），对交互式业务是灾难；但如果你的业务本来就能容忍秒级延迟，TCP 白送的可靠性就是净赚。</p><p>还有一条现实约束：<strong>UDP 在公网上并不总是通</strong>。部分企业网络和运营商会对 UDP 限速甚至阻断，RFC 9114 明确要求客户端在 QUIC 建连失败时回退到基于 TCP 的 HTTP 版本。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「UDP 上做可靠传输，是不是等于重新实现一遍 TCP？」</strong>不是。TCP 的很多设计是为「通用」服务的妥协，比如单一字节流、内核固定实现。QUIC 只重做需要的部分（重传、拥塞控制、流控），并且可以按应用场景调参。</li><li><strong>「QUIC 是不是完全取代 TCP 了？」</strong>没有。HTTP/3 只是 HTTP 的一种映射，QUIC 本身还在演进（RFC 9000 是 2021 年的 1.0，多路径、ECN 等仍在推进），且大量内网服务仍在用 TCP。</li><li><strong>「DNS 为什么主用 UDP？」</strong>因为查询小、一问一答，建连成本占比太高。但响应超过 512 字节（或 EDNS0 协商的更大值）时会截断，客户端要改用 TCP 重查——这也是「UDP 不等于不可靠」的边界。</li><li><strong>「QUIC 的 0-RTT 有什么风险？」</strong>0-RTT 数据没有抗重放保证，攻击者可以重放。所以只应对幂等请求启用。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「UDP 不丢包」——UDP 完全不保证送达，丢包只是不告诉应用。</li><li>说「QUIC 是不可靠协议」——QUIC 提供流级的可靠有序交付，只是把它实现在 UDP 之上。</li><li>把「UDP 快」当成结论——快是因为省了建连、重传、拥塞控制的成本，不是因为协议更高效。</li><li>忽略中间设备：只测了机房内网就断定 QUIC 可用，公网上 UDP 可能被限速。</li></ul>' }
    ],
    sourceHints: [
      { title: '面试鸭 · TCP 如何建立连接（同一题集里的传输层题目）', url: 'https://www.mianshiya.com/commentAll/1850815915596189697', note: '面经题集，仅用于确认「TCP/UDP 选型 + QUIC」是高频题，不作事实依据' },
      { title: '金三银四软件开发面试必背：计算机网络高频 20 题', url: 'https://www.yeyulingfeng.com/a/525152.html', note: 'Q7「TCP 和 UDP 的区别」为固定问法，常见追问是应用场景' }
    ],
    refs: [
      { title: 'RFC 9293 · Transmission Control Protocol (TCP)', url: 'https://www.rfc-editor.org/rfc/rfc9293.html', supports: 'TCP 是可靠有序字节流；可靠性 = 序号检测丢包 + 校验和检测错误 + 重传纠正；ACK 为累积确认' },
      { title: 'RFC 9000 · QUIC: A UDP-Based Multiplexed and Secure Transport', url: 'https://www.rfc-editor.org/rfc/rfc9000.html', supports: 'QUIC 基于 UDP 提供流控、低延迟建连、连接迁移' },
      { title: 'RFC 9114 · HTTP/3', url: 'https://www.rfc-editor.org/rfc/rfc9114.html', supports: 'QUIC 集成 TLS 1.3；UDP 被阻断时应回退 TCP 版 HTTP' }
    ]
  },
  {
    id: 'tcp-reliability',
    title: 'TCP 靠什么保证可靠传输？超时重传的时间是怎么算的？',
    category: '网络',
    date: '2026-12-02',
    time: '22:50',
    read: 8,
    hot: true,
    tags: ['TCP', '重传', 'RTO', '可靠传输'],
    summary: '可靠性 = 序号 + 累积确认 + 校验和 + 重传（超时/快重传）+ 流量控制 + 拥塞控制。RTO 不是固定值，它由 SRTT 和 RTTVAR 动态算出，K=4、初值 1 秒、最小 1 秒，超时后翻倍。',
    sections: [
      { h: '30 秒速答', html: '<p>背这一串就够：<strong>编号、确认、校验、重传、限速</strong>。</p><ul><li><strong>编号</strong>：每个字节都有序号（32 位，回绕按模 2^32 计算），接收方据此发现空洞和重复。</li><li><strong>确认</strong>：累积 ACK，ACK=X 表示 X 之前全收到；重复 ACK 说明中间有洞。</li><li><strong>校验</strong>：逐段校验和（含伪首部，防误路由），TCP 校验和不可选。</li><li><strong>重传</strong>：超时（RTO 到点）或快重传（3 个重复 ACK）触发。</li><li><strong>限速</strong>：流量控制（接收方窗口）防压垮对端，拥塞控制（cwnd）防压垮网络。</li></ul>' },
      { h: '重传的三种触发方式', html: '<p>面试里最容易漏的是「不止一种重传」：</p><ul><li><strong>超时重传</strong>：定时器到期还没收到 ACK。代价最大，因为要白等一个 RTO。</li><li><strong>快速重传</strong>：收到 3 个重复 ACK 就立刻重传，不等定时器。RFC 5681 的原文是「收到 3 个重复 ACK 后重传看起来丢失的段，而不必等重传定时器到期」。</li><li><strong>选择性确认（SACK）</strong>：接收方告诉发送方「我收到了哪些不连续区间」，发送方只补空洞。没有 SACK 时，累积 ACK 只能表达「前面缺了」，一次丢多个包要重传很多冤枉数据。</li></ul><p>现代内核还会用 RACK（基于时间的丢包检测）和 TLP（尾包探测）来减少「等 RTO」的情况，但面试答题时把前三种讲清楚就够了。</p>' },
      { h: 'RTO 怎么算：不是拍脑袋的固定值', html: '<p>RFC 6298 给了一套明确的公式，值得背下来：</p><pre><code>首次测量前：RTO = 1 秒（旧版是 3 秒）\n首次测量 R：SRTT = R，RTTVAR = R/2\n后续测量 R\'：RTTVAR = (1-β)·RTTVAR + β·|SRTT - R\'|   （β = 1/4）\n              SRTT   = (1-α)·SRTT + α·R\'             （α = 1/8）\n每次重算：RTO = SRTT + max(G, K·RTTVAR)             （K = 4）</code></pre><ul><li><strong>最小值 1 秒</strong>（SHOULD，不足则向上取整），<strong>最大值至少 60 秒</strong>。</li><li><strong>超时后必须翻倍</strong>：RTO ← RTO×2，这就是「指数退避」。</li><li><strong>采样有讲究</strong>：Karn 算法要求不能用重传过的段取 RTT 样本，否则会把「重传后的确认」误当成「原包的 RTT」，导致 RTO 越算越小、越重传越乱。</li></ul><p>为什么 K 取 4？因为 RTO 要覆盖「RTT 的波动」，4 倍均值的偏差在工程上足够保守，又不至于等到天荒地老。代价也很明显：<strong>一次超时重传至少白等 1 秒</strong>，这是 TCP 在弱网下延迟抖动的根源。</p>' },
      { h: '场景与取舍', html: '<p><strong>为什么要有最小 RTO？</strong>时钟精度有限，RTT 采样本身有噪声。如果 RTO 算到 10ms，网络稍微抖一下就误判丢包，触发不必要的重传，反而加剧拥塞。RFC 6298 明确说这是为了兼顾粗粒度时钟和避免虚假重传。</p><p><strong>为什么 Linux 的实测值比规范更激进？</strong>Linux 的最小 RTO 是 200ms 而不是 1 秒，因为它用了更高精度的时钟。规范给的是 SHOULD，实现可以更保守，但不能更激进。</p><p><strong>重传不是无限的。</strong>Linux 的 <code>tcp_retries2</code> 默认 15 次，按退避算下来要十几分钟才放弃。所以「TCP 会一直重试到成功」是错的——它最终会返回 ETIMEDOUT 给应用。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「ACK 丢了怎么办？」</strong>发送方会重传数据，接收方收到重复数据后按序号丢弃并再发一次 ACK。所以「ACK 丢失」不会导致数据错乱，只会浪费带宽。</li><li><strong>「接收方收到乱序包怎么办？」</strong>先缓存，同时立刻发重复 ACK 提示发送方有洞；空洞补上后，累积 ACK 一次推进。</li><li><strong>「TCP 保证的是不丢还是不丢不乱？」</strong>保证「要么按序完整送达，要么连接报错」，不保证「每个包都送达」——中间可能重传很多次。</li><li><strong>「为什么有了拥塞控制还要流量控制？」</strong>流量控制保护接收方（别把我缓冲区撑爆），拥塞控制保护网络（别把链路压垮）。两者取最小值生效。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 ACK 说成「逐包确认」——TCP 是累积确认，一个 ACK 可能确认了很多字节。</li><li>把 RTO 说成固定值（如「超时 3 秒重传」）——RTO 是动态计算 + 指数退避。</li><li>答「重传次数无限」——有上限，超限后连接报错。</li><li>漏掉 SACK：只讲累积 ACK，解释不了「为什么现代 TCP 一次丢多个包也能高效恢复」。</li></ul>' }
    ],
    sourceHints: [
      { title: '金三银四软件开发面试必背：计算机网络高频 20 题', url: 'https://www.yeyulingfeng.com/a/525152.html', note: 'Q10「TCP 如何保证可靠传输」直接对应本题，答案框架为序号/确认/重传/流控/拥塞控制' },
      { title: '面试鸭 · 描述 TCP 三次握手和四次挥手的过程及其原理', url: 'https://www.mianshiya.com/commentAll/1811361110423543810', note: '同一题集把「可靠传输机制」作为追问，含超时重传与快重传' }
    ],
    refs: [
      { title: 'RFC 9293 · TCP（可靠性与累积确认）', url: 'https://www.rfc-editor.org/rfc/rfc9293.html', supports: '每字节有序号；ACK 为累积确认；校验和不可选且含伪首部' },
      { title: 'RFC 6298 · Computing TCP\'s Retransmission Timer', url: 'https://www.rfc-editor.org/rfc/rfc6298.html', supports: 'RTO 公式、K=4、初值 1 秒、最小 1 秒、最大≥60 秒、超时翻倍、Karn 算法' },
      { title: 'RFC 5681 · TCP Congestion Control（快重传）', url: 'https://www.rfc-editor.org/rfc/rfc5681.html', supports: '3 个重复 ACK 触发快速重传，不必等定时器' }
    ]
  },
  {
    id: 'tcp-flow-control',
    title: 'TCP 的滑动窗口和流量控制是怎么回事？零窗口了怎么办？',
    category: '网络',
    date: '2026-12-02',
    time: '22:45',
    read: 7,
    hot: true,
    tags: ['TCP', '滑动窗口', '流量控制', '零窗口'],
    summary: '接收方用窗口字段通告「我还能收多少字节」，发送方实际能发的是 min(拥塞窗口, 接收窗口)。窗口字段只有 16 位，靠窗口扩大选项最多放大 2^14 倍到 1GB。窗口为 0 时发送方发探测包，等接收方通告新窗口再恢复。',
    sections: [
      { h: '30 秒速答', html: '<ul><li><strong>接收窗口 rwnd</strong>：接收方在 TCP 头里通告的「还能收多少字节」，是流量控制的依据。</li><li><strong>发送窗口</strong>：实际能发多少 = min(cwnd, rwnd)。cwnd 管网络拥塞，rwnd 管对端缓冲区。</li><li><strong>滑动</strong>：收到 ACK 后窗口左边界右移，新数据进入可发区间。</li><li><strong>零窗口</strong>：接收方缓冲区满，通告 0；发送方启动零窗口探测（发 1 字节），收到窗口更新后再继续。</li><li><strong>扩大因子</strong>：16 位窗口最大 65535 字节，用窗口扩大选项（shift ≤ 14）可到 2^30。</li></ul>' },
      { h: '窗口为什么需要「滑动」', html: '<p>如果每发一个包就停下来等 ACK，吞吐量会被 RTT 锁死：带宽 = 窗口 / RTT。想让 100ms RTT 的链路跑满 1Gbps，窗口得有约 12.5MB。所以 TCP 用「窗口」而不是「停等」——允许一批数据同时在途，收到 ACK 就往前滑。</p><p>发送窗口内分四段：已发已确认、已发未确认、可发未发、不可发。收到 ACK 后，第一段并入历史，窗口右移，第三段变大。这就是「滑动窗口」这个名字的来源。</p><p>关键点：<strong>窗口的单位是字节，不是报文个数</strong>。面试时说「窗口是 10 个包」是不准确的。</p>' },
      { h: '16 位不够用：窗口扩大选项', html: '<p>TCP 头的窗口字段只有 16 位，最大 65535 字节。在长肥管道（高带宽 × 高延迟）上，这个值远远不够，于是 RFC 7323 定义了窗口扩大选项：双方在 SYN 里各自带上 shift 值，之后通告的窗口要左移这么多位。</p><ul><li>shift 上限是 <strong>14</strong>，所以最大窗口是 2^30 字节（约 1GB）。</li><li>选项<strong>只在 SYN/SYN-ACK 里协商</strong>，连接建立后不能再改。</li><li>它只是「提议」，必须双方都发才生效。</li></ul><p>这也解释了一个常见现象：抓包看到的窗口值是「缩小后的」，真实窗口要乘回 2^shift。</p>' },
      { h: '零窗口与糊涂窗口综合征', html: '<p><strong>零窗口</strong>：接收方缓冲区满了，通告 window=0。发送方不能干等——万一窗口更新包丢了就死锁，所以它会周期性发<strong>零窗口探测</strong>（一个字节或一个空段），逼接收方回一个带当前窗口的 ACK。</p><p><strong>糊涂窗口综合征（SWS）</strong>：接收方只要腾出一点空间就通告一个很小的窗口，发送方就立刻发一个很小的包，结果链路上全是几十字节的小包，头部开销占大头。RFC 1122 的解法是两侧都设阈值：接收方攒够一定空间（如 min(MSS, 缓冲区一半)）才通告；发送方用 Nagle 算法把小数据攒起来再发。</p><p>Nagle 的代价是<strong>增加延迟</strong>，所以对时延敏感的交互（如游戏、RPC）会设 <code>TCP_NODELAY</code> 关掉它。</p>' },
      { h: '场景与取舍', html: '<p><strong>窗口开大是好事吗？</strong>不完全是。窗口越大，在途数据越多，越容易把中间路由器的缓冲区填满，造成 bufferbloat（延迟飙升）。所以要有拥塞控制来约束 cwnd，窗口只是「上限」而不是「目标」。</p><p><strong>什么时候会看到「窗口很小但吞吐上不去」？</strong>典型是接收端应用读取太慢（比如日志消费跟不上），内核缓冲区被填满，窗口通告为 0。这时候调大 <code>SO_RCVBUF</code> 只能缓解，根因在消费速度。</p><p><strong>为什么内网传输调大窗口有效？</strong>内网 RTT 小、丢包少，瓶颈常常就是窗口本身；跨公网则先受丢包和拥塞控制约束。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「rwnd 和 cwnd 有什么区别？」</strong>rwnd 是接收方通告的（我还能收多少），cwnd 是发送方自己维护的（网络还能承受多少）。实际发送量取两者最小值。</li><li><strong>「窗口扩大选项能不能连接中途开启？」</strong>不能，只能在 SYN 阶段协商；中途改会导致双方对窗口的理解不一致。</li><li><strong>「零窗口探测发什么？」</strong>通常是一个字节的已发送数据或纯 ACK 探测，目的不是传数据，是要一个带窗口值的响应。</li><li><strong>「Nagle 和延迟 ACK 一起用会怎样？」</strong>经典的 40ms 延迟问题：双方都在等对方，交互式小包会明显变慢，解决办法是关 Nagle 或关延迟 ACK。</li></ul>' },
      { h: '易错点', html: '<ul><li>把窗口当成「包的个数」，实际是字节数。</li><li>说「窗口越大越好」，忽略 bufferbloat 和拥塞控制的约束。</li><li>把流量控制和拥塞控制混为一谈：一个保护接收方，一个保护网络。</li><li>忘了窗口扩大选项只在握手阶段协商，抓包时直接用原始值算吞吐。</li></ul>' }
    ],
    sourceHints: [
      { title: '金三银四软件开发面试必背：计算机网络高频 20 题', url: 'https://www.yeyulingfeng.com/a/525152.html', note: 'Q10 把「流量控制：滑动窗口机制」列为可靠传输的组成部分，常被单独追问' },
      { title: '面试鸭 · TCP 如何建立连接（同题集的传输层追问）', url: 'https://www.mianshiya.com/commentAll/1850815915596189697', note: '确认「窗口/流控」属于传输层高频追问方向' }
    ],
    refs: [
      { title: 'RFC 9293 · TCP（窗口字段与零窗口）', url: 'https://www.rfc-editor.org/rfc/rfc9293.html', supports: '窗口字段含义；接收窗口为 0 时除 ACK 外不接受数据' },
      { title: 'RFC 7323 · TCP Extensions for High Performance', url: 'https://www.rfc-editor.org/rfc/rfc7323.html', supports: '窗口扩大选项 shift 上限 14，最大窗口 2^30；只在 SYN 协商' },
      { title: 'RFC 1122 · Requirements for Internet Hosts（SWS 与 Nagle）', url: 'https://www.rfc-editor.org/rfc/rfc1122.html', supports: '糊涂窗口综合征的成因；Nagle 算法用于抑制小包' }
    ]
  },
  {
    id: 'tcp-congestion-control',
    title: 'TCP 拥塞控制的四个阶段是什么？CUBIC 和 BBR 差在哪？',
    category: '网络',
    date: '2026-12-02',
    time: '22:40',
    read: 9,
    hot: true,
    tags: ['TCP', '拥塞控制', 'CUBIC', 'BBR'],
    summary: '慢启动、拥塞避免、快重传、快恢复是教学归纳，规范里只有前三类机制。核心变量是 cwnd 和 ssthresh。CUBIC 仍把丢包当拥塞信号但用三次函数增长且与 RTT 无关；BBR 直接给链路建模（带宽 × 最小 RTT），不把丢包当主要信号。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>四个阶段：</strong></p><ul><li><strong>慢启动</strong>：cwnd 从初始窗口开始，每收到 ACK 就涨，约每个 RTT 翻倍（指数）。名字骗人，它一点都不慢。</li><li><strong>拥塞避免</strong>：cwnd 超过 ssthresh 后改为线性增长，约每 RTT 加 1 个 MSS。</li><li><strong>快重传</strong>：收到 3 个重复 ACK 立刻重传，不等超时。</li><li><strong>快恢复</strong>：重传后不回到 1，而是把 cwnd 降到 ssthresh 附近继续传。</li></ul><p><strong>超时 vs 快重传的区别：</strong>超时说明网络已经很糟，cwnd 直接砍到 1 个 MSS、ssthresh 减半，重新慢启动；快重传说明只是个别丢包，cwnd 减半后直接进拥塞避免。</p>' },
      { h: '规范里到底怎么写的', html: '<p>「四个阶段」是教材归纳，RFC 5681 的原文只有三块：slow start、congestion avoidance、fast retransmit/fast recovery。答题时点一句「这是教学归纳」会显得可信。</p><p>关键规则（RFC 5681）：</p><ul><li>cwnd &lt; ssthresh 用慢启动，cwnd &gt; ssthresh 用拥塞避免，相等时二者皆可。</li><li>慢启动阶段每个确认新数据的 ACK 让 cwnd 增加不超过一个 SMSS。</li><li>拥塞避免阶段每个 RTT 增加不超过一个 SMSS（常用公式 cwnd += SMSS·SMSS/cwnd）。</li><li>超时丢包：ssthresh = max(FlightSize/2, 2·SMSS)，cwnd 设为 1 个 MSS（loss window）。</li><li>快重传：3 个重复 ACK → ssthresh 减半，cwnd = ssthresh + 3·SMSS（把已经离开网络的 3 个包「补」回来），收到新 ACK 后 cwnd = ssthresh。</li></ul><p><strong>初始窗口有个坑</strong>：RFC 5681 写的是 2/3/4 个 MSS，但它已被 RFC 6928 更新为 <code>min(10·MSS, max(2·MSS, 14600))</code>。现在答「初始 1 个 MSS」或「2~4 个」都过时了。</p>' },
      { h: 'CUBIC：还是丢包驱动，但换了增长曲线', html: '<p>CUBIC 是 RFC 9438，Linux、Windows、Apple 的默认算法。它解决的问题是：Reno 的线性增长在高带宽长距离链路上太慢，且吞吐严重依赖 RTT。</p><p>窗口增长函数：</p><pre><code>W(t) = C·(t - K)^3 + Wmax\nC = 0.4（默认），β = 0.7（乘法递减因子，Reno 是 0.5）</code></pre><ul><li><strong>凹区</strong>（cwnd &lt; Wmax）：快速逼近上次丢包时的窗口，不激进。</li><li><strong>凸区</strong>（cwnd ≥ Wmax）：缓慢试探新上限，避免一下子把网络打爆。</li><li><strong>RTT 无关</strong>：稳态下不同 RTT 的流拥塞窗口接近，吞吐比与 RTT 比成线性反比，比 Reno 公平。</li></ul><p>但它仍然<strong>把丢包当作拥塞信号</strong>：丢包就乘 0.7。这在随机丢包的无线链路上会误判——链路没拥塞，只是信号差。</p>' },
      { h: 'BBR：不猜「丢包=拥塞」，直接建模', html: '<p>BBR 的思路完全不同：它持续测量<strong>瓶颈带宽</strong>（BtlBw）和<strong>最小往返时延</strong>（RTprop），两者相乘得到 BDP，然后按「发送速率 ≈ 瓶颈带宽、在途数据 ≈ BDP」来控速。控制参数有三个：pacing_rate、send_quantum、cwnd。</p><p>和 CUBIC 的关键差异：</p><ul><li><strong>丢包不是主信号</strong>。BBRv3 草案把丢包当作「队列压力」的边界，容忍阈值是每 RTT 2%，而不是「一丢包就砍 30%」。</li><li><strong>浅缓冲/随机丢包链路吞吐明显更高</strong>；<strong>深缓冲链路排队延迟明显更低</strong>（避免 bufferbloat）。</li><li>它需要<strong> pacing</strong>（按速率均匀发包），否则突发会把队列打满。</li></ul><p>注意分寸：BBR 目前仍是 IETF 的 Internet-Draft（目标 Experimental），不是 RFC。说「BBR 是标准」是不准确的。</p>' },
      { h: '场景与取舍', html: '<p><strong>什么时候 CUBIC 更合适？</strong>链路质量好、丢包基本等于拥塞的数据中心内部；生态成熟、和现有流公平共存的经验多。</p><p><strong>什么时候 BBR 更合适？</strong>跨国长肥链路、有一定随机丢包的移动网络、需要低排队的场景。但 BBR 的公平性有争议：和 CUBIC 共存时可能抢占更多带宽，v1 还有「ProbeRTT 期间吞吐掉坑」的问题，v2/v3 在改。</p><p><strong>工程上怎么切？</strong>Linux 用 <code>net.ipv4.tcp_congestion_control</code> 切，但要确认内核模块已加载（bbr 需要 tcp_bbr 模块），且切换是「新连接生效」。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「慢启动为什么叫慢？」</strong>历史命名。它是「从一个窗口开始慢慢试探」，但增长是指数的，实际很快。</li><li><strong>「快恢复为什么要 +3 个 MSS？」</strong>因为收到 3 个重复 ACK 说明有 3 个包已经离开网络到了接收方缓冲区，把 cwnd 虚增 3 个段，才不至于让发送停滞。</li><li><strong>「cwnd 和 rwnd 谁说了算？」</strong>取小值。cwnd 是发送方对网络的估计，rwnd 是接收方的真实容量。</li><li><strong>「为什么高丢包链路吞吐上不去？」</strong>Mathis 公式：吞吐 ≈ MSS/RTT × 1/√p，丢包率 p 越高吞吐越低。BBR 的卖点就是绕开这个关系。</li></ul>' },
      { h: '易错点', html: '<ul><li>把「四个阶段」说成 RFC 里的正式分类——规范里是三类机制。</li><li>说初始窗口是 1 个 MSS——RFC 6928 已改为最多 10 个。</li><li>说「丢包就是拥塞」——这只对 Reno/CUBIC 成立，BBR 不这么认为。</li><li>说 BBR 已经是标准/RFC——它还是草案。</li></ul>' }
    ],
    sourceHints: [
      { title: '金三银四软件开发面试必背：计算机网络高频 20 题', url: 'https://www.yeyulingfeng.com/a/525152.html', note: 'Q10 明确列出「拥塞控制：慢启动、拥塞避免、快重传、快恢复」为必答点' },
      { title: '面试鸭 · TCP 如何建立连接（同题集传输层追问）', url: 'https://www.mianshiya.com/commentAll/1850815915596189697', note: '确认拥塞控制是该题集里的常见追问方向' }
    ],
    refs: [
      { title: 'RFC 5681 · TCP Congestion Control', url: 'https://www.rfc-editor.org/rfc/rfc5681.html', supports: '慢启动/拥塞避免规则、ssthresh 公式、3 个重复 ACK 触发快重传、快恢复六步' },
      { title: 'RFC 6928 · Increasing TCP\'s Initial Window', url: 'https://www.rfc-editor.org/rfc/rfc6928.html', supports: '初始窗口提高到 10 个 MSS（上限 14600 字节）' },
      { title: 'RFC 9438 · CUBIC', url: 'https://www.rfc-editor.org/rfc/rfc9438.html', supports: 'W(t)=C(t-K)^3+Wmax、C=0.4、β=0.7、RTT 无关性、Linux/Windows/Apple 默认' },
      { title: 'IETF draft-ietf-ccwg-bbr · BBR Congestion Control', url: 'https://datatracker.ietf.org/doc/draft-ietf-ccwg-bbr/', supports: '基于模型的拥塞控制、BDP 建模、丢包容忍阈值 2%、仍为 Internet-Draft' }
    ]
  },
  {
    id: 'time-wait-ops',
    title: 'TIME_WAIT 太多怎么排查和处理？为什么不能随便开 tcp_tw_reuse？',
    category: '网络',
    date: '2026-12-02',
    time: '22:35',
    read: 8,
    hot: true,
    tags: ['TCP', 'TIME_WAIT', '运维排障', '端口耗尽'],
    summary: 'TIME_WAIT 是主动关闭方的正常状态，不是泄漏。规范要求等 2MSL（MSL 取 2 分钟），Linux 实际固定 60 秒。真正要治的是「短连接 + 服务端主动关闭」这个设计，调参只能缓解端口耗尽。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>先定性：</strong>TIME_WAIT 只出现在<strong>主动关闭</strong>的一方，作用是「确保最后一个 ACK 能到达对端」+「让旧连接的延迟报文在网络里消失」。它是保护机制，不是 bug。</p><p><strong>什么时候才需要处理：</strong>当这台机器是「主动发起大量短连接」的角色（网关、爬虫、压测机、反向代理回源），本地端口被占满，报 <code>Cannot assign requested address</code>。</p><p><strong>处理顺序（重要）：</strong></p><ol><li>先改设计：用长连接/连接池，或让客户端先关（谁先关谁进 TIME_WAIT）。</li><li>再扩供给：调大 <code>net.ipv4.ip_local_port_range</code>，必要时加源 IP。</li><li>最后才考虑复用：<code>tcp_tw_reuse</code> 且确认时间戳开启。</li></ol><p><strong>绝对不要：</strong>开 <code>tcp_tw_recycle</code>（已被移除）、调小 <code>tcp_max_tw_buckets</code> 硬砍。</p>' },
      { h: '为什么必须有 TIME_WAIT', html: '<p>RFC 9293 对 TIME-WAIT 的定义写得很清楚：等待足够时间，<strong>确保对端收到了终止请求的确认</strong>，同时<strong>避免新连接被旧连接的延迟报文干扰</strong>。</p><p>两个作用对应两个故障：</p><ul><li><strong>最后一个 ACK 丢了</strong>：对端会重传 FIN。如果主动方已经 CLOSED，收到 FIN 只能回 RST，对端会认为「连接异常终止」而不是「正常关闭」。留在 TIME_WAIT 才能重发 ACK。</li><li><strong>旧报文串到新连接</strong>：同一个四元组（源 IP、源端口、目的 IP、目的端口）被复用后，网络里滞留的旧数据可能被新连接当成合法数据收下。等 2MSL 让它们过期。</li></ul><p>规范里 MSL 取 2 分钟（RFC 9293 明确说这是工程选择），所以 2MSL 是 4 分钟。<strong>但 Linux 的 TIME_WAIT 是固定 60 秒</strong>——内核里 <code>TCP_TIMEWAIT_LEN</code> 定义为 <code>60*HZ</code>，注释写着「约 60 秒」，它不跟随 2MSL 的规范值。面试时能说出这个差异，比背「2MSL=4 分钟」更像真做过线上。</p>' },
      { h: '怎么确认是 TIME_WAIT 而不是别的', html: '<p>先分清状态，别一上来就调参：</p><ul><li><code>ss -s</code> 看总览，<code>ss -tan state time-wait | wc -l</code> 数数量。</li><li><code>ss -tan state time-wait sport = :8080</code> 看是哪个本地端口在堆积。</li><li>看方向：<code>ss -tan state time-wait | awk</code> 统计对端端口，如果集中在同一个下游端口，说明是「本机主动关闭下游连接」。</li></ul><p>典型的两类现场：</p><ul><li><strong>端口耗尽</strong>：<code>Cannot assign requested address</code>，本地端口用完了（默认范围约 3 万个，扣掉保留端口）。这时候连接根本建不起来，不是慢，是失败。</li><li><strong>只是数量多</strong>：几万个 TIME_WAIT 但业务正常。这种情况多数不用管，内核有哈希表管理，成本很低。</li></ul><p>关键判断：<strong>TIME_WAIT 不占 CPU、不占文件句柄之外的重资源，它占的是「四元组」这个稀缺资源</strong>。所以问题永远出在「主动关闭 + 短连接 + 单一目标」三件事同时成立时。</p>' },
      { h: '三个参数各自的真实语义', html: '<p><strong>1. tcp_tw_reuse（能开，但要知道边界）</strong></p><p>内核文档的定义是「在协议上安全时，允许复用 TIME_WAIT 的套接字建新连接」，取值 0 关闭 / 1 全局 / 2 仅 loopback，<strong>当前文档给的默认值是 2</strong>（老内核是 0）。它只作用于<strong>出站连接</strong>，且「安全」的判定依赖时间戳（PAWS）——所以时间戳关掉时基本用不上。还有 <code>tcp_tw_reuse_delay</code>（默认 1000ms）控制最短复用延迟。</p><p><strong>风险</strong>：如果对端时间戳不单调（NAT 后面的一堆设备共用一个 IP），PAWS 判断会失效，可能出现「新连接收到旧连接的包」。这就是为什么文档写「未经专家建议不要改」。</p><p><strong>2. tcp_tw_recycle（不要开，已经没了）</strong></p><p>它做的是「快速回收」，man7 标注其存在范围是 Linux 2.4 到 4.11，<strong>4.12 之后已从内核移除</strong>。原因正是它对 NAT 场景不友好：它按「同一个源 IP 的时间戳必须递增」来判断，NAT 后面多台设备的时间戳是乱的，于是大量丢包。今天还在网上教人开这个的帖子，都是十年前的。</p><p><strong>3. tcp_max_tw_buckets（别用来治标）</strong></p><p>文档说它「只是为了防止简单的 DoS 攻击」，超过上限时套接字会被直接关闭并打警告。也就是说，你把它调小，等于让内核帮你提前销毁 TIME_WAIT——协议保护就没了，可能引发 RST 和脏数据。</p><p>另外，<strong>服务端重启时 bind 失败</strong>用的是 <code>SO_REUSEADDR</code>，它允许绑定「只剩 TIME_WAIT」的地址，和 <code>tcp_tw_reuse</code> 不是一回事，别混。</p>' },
      { h: '场景与取舍', html: '<p><strong>反向代理/网关回源</strong>是最典型的场景：客户端连你、你连后端，你是主动关闭方，TIME_WAIT 全堆在你身上。做法是开启到后端的<strong>连接池 + HTTP keep-alive</strong>，把「每请求一条连接」变成「一条连接多请求」，TIME_WAIT 数量直接降几个数量级。</p><p><strong>短连接 API 调用</strong>（比如每次请求都 new 一个 HttpClient）：改成连接池，或者把 <code>Connection: close</code> 换成复用。</p><p><strong>真的必须短连接</strong>（如某些老协议、需要严格隔离）：扩端口范围 + 多绑几个源 IP + 开 reuse（确认时间戳开启、对端不在 NAT 后）。</p><p><strong>服务端要不要主动关？</strong>一般让客户端先关，服务端配 <code>keepalive_timeout</code> 比客户端稍长，避免服务端成为 TIME_WAIT 的承担者。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「TIME_WAIT 会持续多久？」</strong>规范是 2MSL（MSL 建议 2 分钟），Linux 实现固定 60 秒。不要说「固定 4 分钟」。</li><li><strong>「能不能直接把 TIME_WAIT 时间调短？」</strong>没有这个开关。<code>tcp_fin_timeout</code> 管的是 FIN_WAIT_2，不是 TIME_WAIT，调它没用还可能引入半开连接。</li><li><strong>「大量 CLOSE_WAIT 是什么问题？」</strong>完全不同：CLOSE_WAIT 是被动关闭方没有调用 close，通常是应用代码漏了关闭连接（连接泄漏），要去查代码而不是调内核参数。</li><li><strong>「为什么客户端侧更容易端口耗尽？」</strong>因为客户端用「临时端口」标识连接，范围只有几万；服务端用固定端口 + 四元组区分，不受这个限制。</li></ul>' },
      { h: '易错点', html: '<ul><li>把 TIME_WAIT 当故障：数量多但业务正常时不用处理。</li><li>用 <code>tcp_tw_recycle</code>：已被移除，且历史上有 NAT 丢包事故。</li><li>调 <code>tcp_fin_timeout</code> 治 TIME_WAIT：治错了对象。</li><li>把 CLOSE_WAIT 和 TIME_WAIT 混着讲：一个是泄漏，一个是正常回收。</li><li>说「TIME_WAIT 是 2MSL=4 分钟」：Linux 实际是 60 秒。</li></ul>' }
    ],
    sourceHints: [
      { title: '金三银四软件开发面试必背：计算机网络高频 20 题', url: 'https://www.yeyulingfeng.com/a/525152.html', note: 'Q11「什么是 TIME_WAIT 状态？为什么要等 2MSL」为固定问法' },
      { title: '面试鸭 · 描述 TCP 三次握手和四次挥手的过程及其原理', url: 'https://www.mianshiya.com/commentAll/1811361110423543810', note: '题集把 TIME_WAIT 作为挥手题的必追问，常见延伸是「服务器大量 TIME_WAIT 怎么办」' }
    ],
    refs: [
      { title: 'RFC 9293 · TCP（TIME-WAIT 定义与 MSL）', url: 'https://www.rfc-editor.org/rfc/rfc9293.html', supports: 'TIME-WAIT 的两个作用；MSL 取 2 分钟为工程选择；超时 2MSL 后删除 TCB' },
      { title: 'Linux 内核源码 include/net/tcp.h（TCP_TIMEWAIT_LEN）', url: 'https://raw.githubusercontent.com/torvalds/linux/master/include/net/tcp.h', supports: 'TCP_TIMEWAIT_LEN = 60*HZ，注释「about 60 seconds」' },
      { title: 'Linux 内核文档 · ip-sysctl（tcp_tw_reuse / tcp_max_tw_buckets）', url: 'https://docs.kernel.org/networking/ip-sysctl.html', supports: 'tcp_tw_reuse 取值 0/1/2 与默认值 2；tcp_max_tw_buckets 超限直接关闭套接字' },
      { title: 'man7 · tcp(7)（tcp_tw_recycle 存续版本、tcp_fin_timeout 语义）', url: 'https://man7.org/linux/man-pages/man7/tcp.7.html', supports: 'tcp_tw_recycle 存在于 Linux 2.4–4.11；tcp_fin_timeout 默认 60 秒、管的是 FIN_WAIT_2' }
    ]
  },
  {
    id: 'http-1-2-3',
    title: 'HTTP/1.1、HTTP/2、HTTP/3 各解决了什么问题？',
    category: '网络',
    date: '2026-12-02',
    time: '22:30',
    read: 8,
    hot: true,
    tags: ['HTTP', 'HTTP/2', 'HTTP/3', 'QUIC', '队头阻塞'],
    summary: 'HTTP/1.1 是文本 + 一条连接一次一个响应；HTTP/2 用二进制分帧把多个流塞进一条 TCP 连接，解决了应用层队头阻塞；HTTP/3 把传输层换成 QUIC，才解决 TCP 层的队头阻塞。两刀要分开讲。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>一句话主线：每一代都在解决「等待」。</strong></p><ul><li><strong>HTTP/1.1</strong>：文本协议，默认持久连接，但一条连接上请求要排队（管道化有队头阻塞，实践中基本废弃）。浏览器靠「同域 6 条连接」硬扛并发。</li><li><strong>HTTP/2</strong>：二进制分帧 + 流（Stream）+ 一条连接多路复用 + HPACK 头压缩。解决的是 <strong>HTTP 层</strong>队头阻塞。</li><li><strong>HTTP/3</strong>：把 TCP 换成 QUIC（基于 UDP），TLS 1.3 内置，流级可靠 + QPACK。解决的是 <strong>TCP 层</strong>队头阻塞。</li></ul><p>关键分界：<strong>HTTP/2 的队头阻塞没消失，只是从应用层下沉到了传输层。</strong></p>' },
      { h: 'HTTP/1.1：问题不在语法，在排队', html: '<p>HTTP/1.1 的报文是纯文本，人类可读，但解析要处理各种空白和容错，RFC 9114 直接点出这带来「解析复杂度和对变体行为的过度容忍」。</p><p>更致命的是并发模型：一条连接上，响应必须按请求顺序返回。于是有两条路：</p><ul><li><strong>开多条连接</strong>：浏览器对同域通常开 6 条左右。代价是每条连接都要独立做三次握手和拥塞控制，而 TCP 的拥塞控制不跨连接共享，等于每个连接都要重新「试探网络」。</li><li><strong>管道化（pipelining）</strong>：一次发多个请求，但响应仍要按序返回，前一个慢就全堵。加上中间设备兼容性差，实际上没推广开。</li></ul><p>所以 HTTP/1.1 时代的优化手段都很「土」：域名分片、雪碧图、内联资源、资源合并——本质都是在绕开「一条连接一次一个响应」。</p>' },
      { h: 'HTTP/2：一条连接，多条流', html: '<p>RFC 9113 的摘要说得很直白：HTTP/2 通过<strong>字段压缩</strong>和<strong>在同一连接上并发多个交换</strong>来提升效率、降低延迟。</p><ul><li><strong>二进制分帧</strong>：报文拆成带 Stream ID 的帧，多个流的帧交错发送，接收端按 ID 重组。</li><li><strong>多路复用</strong>：一条 TCP 连接承载所有请求，不再需要 6 条连接和域名分片。</li><li><strong>HPACK</strong>：静态表 + 动态表 + Huffman 编码，重复的头（Cookie、User-Agent）只传索引。</li><li><strong>流控</strong>：连接级和流级都有 WINDOW_UPDATE，防止某条流把连接吃干。</li><li><strong>优先级</strong>：RFC 9113 已经<strong>弃用了</strong>原来的优先级树信令（改用 RFC 9218 的优先级头），这点很多资料还在讲旧的。</li></ul><p>但它有一个绕不过去的残留：<strong>TCP 不知道有「流」这回事</strong>。一个包丢了，内核要等它重传完成才把后续数据交给应用层，所有流一起等。</p>' },
      { h: 'HTTP/3：换掉传输层才治本', html: '<p>RFC 9114 把这件事写成了标准原文，值得直接引：</p><blockquote><p>「因为 HTTP/2 多路复用的并行性对 TCP 的丢包恢复机制不可见，一个丢失或重排的包会导致所有活跃事务一起停顿，不管该事务是否真的受影响。」</p></blockquote><p>HTTP/3 的做法是把可靠性下沉到「流」：QUIC 在 UDP 之上实现每条流独立的有序交付和重传，丢包只阻塞所属的那条流。同时：</p><ul><li><strong>握手合并</strong>：QUIC 把传输握手和 TLS 1.3 合成一次，首次 1-RTT，会话恢复 0-RTT。</li><li><strong>QPACK</strong> 替代 HPACK：因为 QUIC 的流可能乱序到达，QPACK 让编码器控制「允许多少队头阻塞」，在压缩率和延迟之间取舍。</li><li><strong>连接迁移</strong>：用 Connection ID 标识连接，换网络（Wi-Fi → 4G）不用重连。</li></ul><p>代价：QUIC 在用户态实现，CPU 开销比内核 TCP 高；UDP 可能被中间设备限速或阻断，RFC 9114 要求此时回退到 TCP 版 HTTP。</p>' },
      { h: '场景与取舍', html: '<p><strong>HTTP/2 什么时候收益最大？</strong>资源多、并发请求多、RTT 较高的站点（典型是网页）。对内网微服务（gRPC），HTTP/2 的多路复用和头压缩也很划算。</p><p><strong>HTTP/2 什么时候反而更差？</strong>丢包率高的链路。一条连接承载所有请求，丢一个包全连接停等，比 HTTP/1.1 的 6 条连接更容易「一颗老鼠屎坏一锅汤」。</p><p><strong>HTTP/3 什么时候收益最大？</strong>移动网络、弱网、跨洲长链路——这些场景丢包和切换频繁，流级恢复和连接迁移的价值直接体现。反过来，低延迟内网里 HTTP/3 的提升很有限，还要付出用户态协议栈的 CPU 成本。</p><p><strong>服务端推送还要不要提？</strong>协议里仍有，但主流浏览器已经移除支持，别再当卖点讲。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「HTTP/2 多路复用为什么没彻底解决队头阻塞？」</strong>因为它只改了 HTTP 层的排队方式，TCP 仍是单条有序字节流；丢包时内核阻塞整条连接。</li><li><strong>「HTTP/3 用 UDP 怎么保证可靠？」</strong>QUIC 自己实现包序号、ACK、重传、拥塞控制，只是实现在用户态，且按流隔离。</li><li><strong>「0-RTT 有什么代价？」</strong>有重放风险，只适合幂等请求；且部分中间设备会缓存/重放早期数据。</li><li><strong>「HTTP/2 一定要 TLS 吗？」</strong>规范上不强制（有 h2c），但浏览器只对 TLS 上的 HTTP/2 生效，所以公网实际等于必须。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「HTTP/2 解决了队头阻塞」——只解决了应用层那一半。</li><li>把 HPACK 和 QPACK 搞混：前者假设有序传输，后者为乱序设计。</li><li>说「HTTP/3 比 HTTP/2 快」——取决于网络条件，弱网收益大，内网可能更慢。</li><li>继续讲 HTTP/2 的优先级树：RFC 9113 已弃用该信令。</li></ul>' }
    ],
    sourceHints: [
      { title: '面试鸭 · HTTP 2.0 和 3.0 有什么区别？', url: 'https://www.mianshiya.com/commentAll/1780933295710695426', note: '高频原题，常见追问是「HTTP/2 还有没有队头阻塞」' },
      { title: '前端与网络高频面试题（Front Talk）', url: 'https://front-talk.com/news/YMlhMmWvJd', note: '把 HTTP/1.1→2→3 的演进列为网络必考项，含 TLS 版本与 RTT 对比' }
    ],
    refs: [
      { title: 'RFC 9113 · HTTP/2', url: 'https://www.rfc-editor.org/rfc/rfc9113.html', supports: '字段压缩 + 同连接并发多交换；本版弃用原优先级信令' },
      { title: 'RFC 9114 · HTTP/3', url: 'https://www.rfc-editor.org/rfc/rfc9114.html', supports: 'HTTP/2 多路复用对 TCP 丢包恢复不可见导致全事务停顿；QUIC 内置 TLS 1.3；UDP 被阻断时回退 TCP' },
      { title: 'RFC 9204 · QPACK', url: 'https://www.rfc-editor.org/rfc/rfc9204.html', supports: '为乱序传输设计的头压缩，编码器可控制队头阻塞程度' },
      { title: 'RFC 9112 · HTTP/1.1', url: 'https://www.rfc-editor.org/rfc/rfc9112.html', supports: 'HTTP/1.1 默认持久连接；管道化的使用约束' }
    ]
  },
  {
    id: 'http-status-codes',
    title: 'HTTP 常见状态码怎么记？301/302/307/308 到底差在哪？',
    category: '网络',
    date: '2026-12-02',
    time: '22:25',
    read: 7,
    hot: true,
    tags: ['HTTP', '状态码', '重定向', '接口设计'],
    summary: '按语义分组记：2xx 成功、3xx 重定向、4xx 客户端错、5xx 服务端错。重定向的关键不是「永久/临时」，而是「方法保不保」：301/302 历史上允许把 POST 改成 GET，307/308 不允许，303 一定变 GET。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>先记四组：</strong>2xx 成功、3xx 要你再去别处、4xx 你错了、5xx 我错了。</p><p><strong>再记重定向的两根轴：</strong></p><ul><li>永久 vs 临时：301/308 永久（可缓存、可改书签），302/303/307 临时。</li><li>方法保不保：<strong>307/308 明确不允许改方法</strong>；301/302 <strong>历史上允许</strong>把 POST 改成 GET（RFC 9110 原文写的是「For historical reasons, a user agent MAY change the request method from POST to GET」）；303 的语义就是「去用 GET 拿结果」。</li></ul><p><strong>三个高频对比：</strong>401 缺凭据（必须带 WWW-Authenticate）vs 403 权限不够；502 上游回了无效响应 vs 504 上游没及时回；200 有 body vs 204 明确无 body。</p>' },
      { h: '重定向：为什么会有「改方法」这回事', html: '<p>早年浏览器实现 302 时，普遍把 POST 直接改成 GET 去请求新地址——因为「重定向后重新提交表单」会造成重复下单。这个行为后来被写进规范，成了「历史原因允许」。</p><p>于是有了 307：语义和 302 一样是临时，但明确 <strong>MUST NOT 改变请求方法</strong>。308 是 301 的「保方法」版本。</p><p><strong>一个容易踩的细节</strong>：308 的「不允许改方法」这句原文写在 RFC 7538 里（「与 301 相似，除了不允许把 POST 改成 GET」）。RFC 9110 的 308 小节并没有复述这句，只在附录里声明「对 RFC 7538 无变更」。所以严格说，这个约束是靠 7538 的语义延续的，不是 9110 正文的 MUST。面试时能指出这一点，说明真读过规范。</p><p><strong>工程结论</strong>：只要你的重定向后面跟着非幂等操作（支付、下单、提交），就用 307/308，别用 301/302。</p>' },
      { h: '4xx 与 5xx：分清「谁的错」', html: '<ul><li><strong>400</strong>：报文本身有问题（语法错、参数缺失）。</li><li><strong>401</strong>：没提供有效凭据。规范要求响应<strong>必须</strong>带 <code>WWW-Authenticate</code>，告诉客户端「用什么方式认证」。</li><li><strong>403</strong>：身份我知道了，但你没权限。规范还写了「不要用同样的凭据自动重试」。</li><li><strong>404 vs 410</strong>：从来没存在 vs 曾经存在但已永久删除。</li><li><strong>405</strong>：路径对、方法不对，响应要带 <code>Allow</code> 头。</li><li><strong>409</strong>：状态冲突（并发更新、唯一键冲突）。</li><li><strong>429</strong>：限流。配合 <code>Retry-After</code>。</li></ul><p>5xx 里最常被问的两个：</p><ul><li><strong>502 Bad Gateway</strong>：作为网关/代理时，从上游收到了<strong>无效响应</strong>（进程挂了、返回了非 HTTP 内容、连接被重置）。</li><li><strong>504 Gateway Timeout</strong>：上游<strong>没有及时</strong>返回（超时）。</li></ul><p>区分方法：502 是「回了，但不对」，504 是「压根没回」。线上排查时 502 先看后端进程和端口，504 先看超时配置和后端耗时。</p>' },
      { h: '场景与取舍', html: '<p><strong>接口设计</strong>：客户端错误一律 4xx 并给可读的错误码，服务端错误一律 5xx，不要用 200 包一个 <code>{code: 500}</code>——那会让监控、网关、重试策略全部失效。</p><p><strong>重定向选型</strong>：域名迁移/HTTPS 跳转用 301 或 308；临时维护页用 302 或 307；表单提交后跳结果页用 303（浏览器会改用 GET，天然避免刷新重复提交）。</p><p><strong>缓存相关</strong>：304 只用于条件 GET/HEAD，它不带 body，只更新缓存元数据。用错了（比如对 POST 返回 304）会让客户端行为不可预期。</p><p><strong>网关层</strong>：Nginx 的 <code>proxy_next_upstream</code> 默认只在连接错误/超时时换后端，但如果把 <code>http_502</code>、<code>http_504</code> 也加进重试条件，后端返回 502 就会触发「换一台重试」，把一次失败放大成多次——这也是「不要乱造 5xx」的原因之一。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「301 和 302 对 SEO 的影响？」</strong>301 表示永久，搜索引擎会转移权重；302 是临时，保留原 URL 的权重。这是工程共识，不是 RFC 的规定。</li><li><strong>「304 是怎么产生的？」</strong>客户端带 <code>If-None-Match</code>/<code>If-Modified-Since</code>，服务端判断没变，回 304 让客户端用本地缓存。</li><li><strong>「499 是什么？」</strong>不是标准状态码，是 Nginx 自己的「客户端提前关闭连接」，别写进对外接口文档。</li><li><strong>「401 和 403 能互换吗？」</strong>不能。401 要带认证挑战，403 表示认证已通过但授权失败；混用会让客户端不知道该不该重新登录。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「302 是临时重定向且保持方法」——302 历史上允许改成 GET，保方法的是 307。</li><li>把 401 和 403 混为一谈，或者 401 不带 WWW-Authenticate。</li><li>用 200 包错误码，导致网关/监控/重试全部失效。</li><li>把 502 和 504 说反：502 是响应无效，504 是响应超时。</li><li>把 499 当标准码写进 API 文档。</li></ul>' }
    ],
    sourceHints: [
      { title: '金三银四软件开发面试必背：计算机网络高频 20 题', url: 'https://www.yeyulingfeng.com/a/525152.html', note: '状态码与 Cookie/Session 同属该题集的 HTTP 部分' },
      { title: '技术面试中的 HTTP vs HTTPS（同一批网络面试题盘点）', url: 'https://pasqualepillitteri.it/zh/news/1858/http-vs-https-jishu-mianshi-tls-handshake', note: '提到「五个 HTTP 状态码族」是常见基础考察点' }
    ],
    refs: [
      { title: 'RFC 9110 · HTTP Semantics §15', url: 'https://www.rfc-editor.org/rfc/rfc9110.html', supports: '301/302 的「MAY change POST to GET」注记；307 MUST NOT 改方法；401 MUST 带 WWW-Authenticate；403 语义；502/504 定义' },
      { title: 'RFC 7538 · HTTP Status Code 308', url: 'https://www.rfc-editor.org/rfc/rfc7538.html', supports: '308 与 301 的区别是不允许把 POST 改成 GET' }
    ]
  },
  {
    id: 'https-handshake',
    title: 'HTTPS 的握手过程是怎样的？为什么既用非对称又用对称加密？',
    category: '网络',
    date: '2026-12-02',
    time: '22:20',
    read: 9,
    hot: true,
    tags: ['HTTPS', 'TLS', '握手', 'TLS 1.3'],
    summary: 'HTTPS 就是 HTTP over TLS。非对称（或密钥交换）只用来「安全地协商出一个会话密钥」，真正的数据用对称加密传，因为对称快几个数量级。TLS 1.2 完整握手 2 个往返，TLS 1.3 压到 1 个，会话恢复还能 0-RTT。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>一句话：</strong>先用非对称/密钥交换解决「怎么在不安全的信道上商量出一个只有双方知道的密钥」，再用对称加密传数据。</p><p><strong>TLS 1.2 完整握手（4 个 flight，2-RTT）：</strong></p><ol><li>客户端 → 服务器：ClientHello（支持的版本、密码套件、随机数 A、SNI）。</li><li>服务器 → 客户端：ServerHello（选定套件、随机数 B）+ Certificate + ServerKeyExchange（ECDHE 时有）+ ServerHelloDone。</li><li>客户端 → 服务器：验证证书 → ClientKeyExchange（ECDHE 的公钥份额）+ ChangeCipherSpec + Finished。</li><li>服务器 → 客户端：ChangeCipherSpec + Finished。</li></ol><p>双方用「随机数 A + 随机数 B + 预主密钥」推出会话密钥，之后全部用对称加密。</p><p><strong>TLS 1.3 压到 1-RTT：</strong>客户端在 ClientHello 里就把 key_share 带上，服务器直接算密钥，一轮往返就完成；会话恢复时还能带 0-RTT 数据。</p>' },
      { h: '为什么必须「混合加密」', html: '<p>两种加密各有硬伤：</p><ul><li><strong>纯对称</strong>：快，但双方要先有同一个密钥。在公网上怎么把密钥安全送过去？直接发明文等于没加密。</li><li><strong>纯非对称</strong>：不用预先共享密钥，但慢——RSA 一次运算比 AES 慢几个数量级，拿它加密几 MB 的页面会卡死。</li></ul><p>所以标准做法是「非对称只做一次密钥协商，之后全走对称」。这就是 TLS 的核心设计，不是妥协，是最优解。</p><p><strong>注意 TLS 1.3 的变化</strong>：它删掉了静态 RSA 密钥交换（客户端用服务器公钥加密预主密钥那一套），所有公钥交换都必须提供<strong>前向保密</strong>——临时密钥对用完即弃，服务器私钥将来泄露也解不开历史流量。这是 RFC 8446 明确列出的主要差异之一。</p>' },
      { h: '握手到底在防什么', html: '<p>把三个攻击对应到握手的三个动作，就记住了：</p><ul><li><strong>防窃听</strong> → 协商出会话密钥，之后对称加密。</li><li><strong>防篡改</strong> → Finished 消息带握手 transcript 的 MAC，任何一方改动过握手内容都会校验失败。</li><li><strong>防冒充</strong> → 证书 + 签名：服务器用私钥签握手内容，客户端用证书里的公钥验签，并顺着证书链验到本地信任锚。</li></ul><p>TLS 1.3 还多做了一件事：<strong>ServerHello 之后的所有握手消息都加密</strong>（包括证书），这样中间人连「你访问的是哪家证书」都看不到，只能看到 SNI（除非上 ECH）。</p>' },
      { h: '场景与取舍', html: '<p><strong>0-RTT 要不要开？</strong>能省一个往返，但有<strong>重放风险</strong>——攻击者可以把 0-RTT 数据重放一遍。所以只应对幂等请求（GET 静态资源）开，支付、下单这类绝不能走 0-RTT。</p><p><strong>会话复用怎么选？</strong>Session ID 由服务器存状态，Session Ticket 把状态加密后交给客户端存。前者对服务器内存有压力，后者更适合水平扩展；但 Ticket 的密钥要轮换，否则前向保密性会打折。</p><p><strong>证书链为什么经常配错？</strong>很多服务器只配了站点证书，没配中间证书。桌面浏览器会自动补链（AIA 拉取），但部分移动端/Java 客户端不会，表现为「浏览器正常、App 报证书错误」。</p><p><strong>性能账怎么算？</strong>TLS 1.3 + 会话复用 + HTTP/2 之后，握手开销在总延迟里占比已经很小；真正的瓶颈通常在 DNS、TCP 慢启动和后端处理。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「HTTPS 用的是对称还是非对称？」</strong>两者都用，但用途不同：非对称用于密钥协商和身份认证，对称用于数据传输。</li><li><strong>「为什么要两个随机数？」</strong>保证会话密钥的随机性：即使一方随机数被预测，双方随机数混合后仍不可控。TLS 1.3 里叫 ClientHello.random 和 ServerHello.random。</li><li><strong>「TLS 1.3 比 1.2 快多少？」</strong>完整握手从 2-RTT 降到 1-RTT，会话恢复从 1-RTT 降到 0-RTT；同时删掉了大量 legacy 算法，密码套件从几十个简化到几个。</li><li><strong>「中间人能解密 HTTPS 吗？」</strong>能，但必须让客户端信任它的证书（企业代理就是这么干的，在终端装根证书）。否则只能看到 SNI 和流量特征。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「HTTPS 全程用非对称加密」——最典型的错答。</li><li>说「HTTPS 绝对安全」——它不防服务端被攻破，也不隐藏 IP 和域名（SNI 仍明文，除非 ECH）。</li><li>把 TLS 1.2 说成 1-RTT：完整握手是 2 个往返。</li><li>说「TLS 1.3 不需要证书」——只是证书消息被加密传输，验证逻辑一点没少。</li><li>把 0-RTT 当成「总是更快更安全」——它有重放风险。</li></ul>' }
    ],
    sourceHints: [
      { title: '面试鸭 · HTTP 和 HTTPS 有什么区别？', url: 'https://www.mianshiya.com/favour/1832999715339554818/question/1780933295714889729', note: '高频原题，标准追问方向就是 TLS 握手与 ECDHE' },
      { title: '字节跳动后端面经 · HTTP 和 HTTPS 有什么区别？（面试大师整理）', url: 'https://mianshidashi.cn/interview-questions/bytedance/backend-development/bytedance-networking-http-0506a2ed', note: '真实面经题，答案模板覆盖协议栈/安全能力/端口/性能' },
      { title: '前端与网络高频面试题（Front Talk）', url: 'https://front-talk.com/news/YMlhMmWvJd', note: '给出 TLS 1.2（2-RTT）与 TLS 1.3（1-RTT）的对比表，可作追问线索' }
    ],
    refs: [
      { title: 'RFC 8446 · TLS 1.3', url: 'https://www.rfc-editor.org/rfc/rfc8446.html', supports: '新增 0-RTT；删除静态 RSA 与 DH 套件，公钥交换全部前向保密；ServerHello 之后握手消息加密' },
      { title: 'RFC 5246 · TLS 1.2', url: 'https://www.rfc-editor.org/rfc/rfc5246.html', supports: 'TLS 1.2 完整握手的消息序列（4 个 flight）' },
      { title: 'RFC 9110 · HTTP Semantics §4.3.4（https 证书校验）', url: 'https://www.rfc-editor.org/rfc/rfc9110.html', supports: '客户端 MUST 校验服务身份，且需要配置信任锚' }
    ]
  },
  {
    id: 'tls-certificate-chain',
    title: '数字证书和信任链是怎么回事？中间人为什么伪造不了证书？',
    category: '网络',
    date: '2026-12-02',
    time: '22:15',
    read: 8,
    hot: false,
    tags: ['HTTPS', '证书', 'CA', 'PKI'],
    summary: '证书干一件事：把「域名」和「公钥」绑在一起，再由 CA 用自己的私钥签名背书。客户端不信任证书本身，只信任预置在系统里的根 CA，然后顺着签名链一级级验上去。中间人拿不到可信 CA 对「目标域名」的签名，所以伪造不出来。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>证书 = 身份信息（域名/组织）+ 公钥 + CA 的签名。</strong></p><p><strong>验证是「逐级验签」，不是「看证书长得对不对」：</strong></p><ol><li>用签发者的公钥验证这张证书的签名；</li><li>签发者本身也要有一张证书，继续往上验；</li><li>直到验到<strong>信任锚</strong>——预置在操作系统/浏览器里的根 CA。链条到此结束。</li></ol><p><strong>还要检查四件事：</strong>域名是否匹配、有效期是否覆盖当前时间、用途是否正确（BasicConstraints/KeyUsage）、是否被吊销（CRL/OCSP）。</p><p><strong>为什么伪造不了？</strong>因为签名需要 CA 的私钥，而中间人只有自己的密钥对，签出来的证书在客户端验签时过不了——除非客户端被装了它的根证书。</p>' },
      { h: '信任链的本质：信任是「预置」的，不是「推导」的', html: '<p>RFC 5280 把信任锚定义为「路径验证算法的输入」：验证一条证书路径，起点必须是某个信任锚，算法需要它的公钥、名字和约束。</p><p>这句话翻译成人话：<strong>PKI 不是数学上证明「这是某公司」，而是「你选择相信谁」</strong>。浏览器和操作系统出厂时预置了一份根 CA 列表，你访问 HTTPS 站点时，验证链只要能追到列表里的某个根，就认为可信。</p><p>所以：</p><ul><li><strong>自签证书</strong>在内网能用，但客户端必须手动信任它，否则一律报警。</li><li><strong>企业代理做 HTTPS 解密</strong>，本质就是给终端装一个根证书，然后现场签发假证书——技术上完全可行，因为信任锚被你改了。</li><li><strong>证书被吊销</strong>（私钥泄露）后，靠 CRL 或 OCSP 让客户端提前拒绝。</li></ul>' },
      { h: '一次完整的校验都查什么', html: '<p>面试时只答「验证签名」会被追问。完整的检查项：</p><ul><li><strong>签名链</strong>：每一级用上一级的公钥验签，算法和参数要匹配。</li><li><strong>有效期</strong>：notBefore / notAfter 覆盖当前时间。过期证书在浏览器里是硬错误。</li><li><strong>名字匹配</strong>：证书的 SAN（Subject Alternative Name）里要有你访问的域名。RFC 9110 要求客户端按 RFC 6125 的流程构造参考身份并匹配——<strong>证书的 CN 字段早就不是主要依据了，看 SAN</strong>。</li><li><strong>用途约束</strong>：BasicConstraints 标明「是不是 CA」，KeyUsage 标明「这把钥匙能不能签证书」。中间证书缺了 CA:TRUE，链就断了。</li><li><strong>吊销状态</strong>：CRL 列表或 OCSP 查询。现实中很多客户端为了性能会软失败（查不到也放行），这是已知的取舍。</li></ul><p>补一个工程细节：<strong>证书链要配全</strong>。服务器只发站点证书、不发中间证书时，桌面浏览器能靠 AIA 扩展自动补链，但很多移动端和 Java 客户端不会，表现就是「浏览器正常、App 报 handshake failed」。</p>' },
      { h: '场景与取舍', html: '<p><strong>DV / OV / EV 的区别</strong>：DV 只验证域名控制权（DNS 或文件校验），签发最快最便宜；OV 还要验证组织真实存在；EV 验证最严，曾经会在地址栏显示绿色公司名（现在主流浏览器已取消这个展示）。安全强度上，三者对「防中间人」的作用差不多，差别在「身份可信度」。</p><p><strong>免费证书够用吗？</strong>对绝大多数站点够用。DV 证书通过 ACME 协议（RFC 8555）自动签发和续期，把「忘记续期导致故障」这个最常见的事故源消掉了。</p><p><strong>内网怎么办？</strong>两条路：自建 CA（把根证书推给所有客户端），或用公有 CA 签发内网域名证书（需要能完成域名验证）。前者可控但运维成本高，后者省事但域名会暴露在证书透明度日志里。</p><p><strong>双向认证（mTLS）</strong>：服务端也验客户端证书，常用于服务间调用。代价是证书分发和轮换复杂，很多团队最后改用短期 Token。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「证书里为什么有公钥，私钥在哪？」</strong>私钥只在服务器上，永远不出网。证书是公开的，谁都能下载。</li><li><strong>「证书能加密数据吗？」</strong>不能。它只负责「认证身份 + 传递公钥」，加密是握手协商出来的会话密钥干的。</li><li><strong>「为什么根证书不会被伪造？」</strong>根证书是预置的，不走网络获取；伪造根证书需要先攻破终端。所以攻击者的现实路径是「骗用户点继续访问」或「装一个假根」。</li><li><strong>「证书透明度（CT）是什么？」</strong>要求证书必须记录到公开日志，域名所有者能发现自己被签发了意外证书。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「证书用来加密数据」——它用来认证和传公钥。</li><li>只看 CN 不看 SAN——现代证书的域名都在 SAN 里。</li><li>忽略中间证书：只配叶子证书，导致部分客户端握手失败。</li><li>把「自签证书不安全」绝对化：内网导入信任后是可用的，问题在分发和轮换。</li><li>以为吊销一定会生效：软失败的客户端可能照常放行。</li></ul>' }
    ],
    sourceHints: [
      { title: '面试鸭 · HTTP 和 HTTPS 有什么区别？', url: 'https://www.mianshiya.com/favour/1832999715339554818/question/1780933295714889729', note: '「证书/CA 验证」是该题的标准追问链' },
      { title: '技术面试中的 HTTP vs HTTPS：超越「它是加密的」', url: 'https://pasqualepillitteri.it/zh/news/1858/http-vs-https-jishu-mianshi-tls-handshake', note: '把「证书信任链」「为什么自签会报警」列为面试官真正想听的点' }
    ],
    refs: [
      { title: 'RFC 5280 · Internet X.509 PKI Certificate and CRL Profile', url: 'https://www.rfc-editor.org/rfc/rfc5280.html', supports: '信任锚是路径验证的输入；验证目标是「名字与公钥的绑定」；CRL 吊销检查' },
      { title: 'RFC 9110 · HTTP Semantics §4.3.4', url: 'https://www.rfc-editor.org/rfc/rfc9110.html', supports: '客户端 MUST 校验服务身份，需配置信任锚，按 RFC 6125 构造参考身份' },
      { title: 'RFC 8555 · ACME（自动证书签发与续期）', url: 'https://www.rfc-editor.org/rfc/rfc8555.html', supports: '证书可自动化签发与续期，降低过期事故' }
    ]
  },
  {
    id: 'url-to-page',
    title: '从输入 URL 到页面显示，中间发生了什么？',
    category: '网络',
    date: '2026-12-02',
    time: '22:10',
    read: 8,
    hot: true,
    tags: ['HTTP', 'DNS', '综合题', '性能优化'],
    summary: '按层拆：解析 URL → DNS 解析 → TCP 建连 → TLS 握手（HTTPS）→ 发 HTTP 请求 → 收响应 → 浏览器渲染。这道题真正考的是「你能不能说清每一段能优化什么」，而不是背渲染流水线。',
    sections: [
      { h: '30 秒速答', html: '<p><strong>七步，按协议栈从下往上数：</strong></p><ol><li><strong>解析 URL</strong>：拆出 scheme、host、port、path、query。</li><li><strong>DNS 解析</strong>：域名 → IP。依次查浏览器缓存、系统缓存/hosts、本地 DNS 服务器，再由它递归/迭代问到权威服务器。</li><li><strong>TCP 建连</strong>：三次握手，选端口（HTTP 80 / HTTPS 443）。</li><li><strong>TLS 握手</strong>：HTTPS 才有，1~2 个往返协商会话密钥。</li><li><strong>发 HTTP 请求</strong>：请求行 + 头 + 体，可能带 Cookie、缓存验证头。</li><li><strong>收响应</strong>：状态码 + 头 + 体，可能命中缓存（304）或走 CDN。</li><li><strong>渲染</strong>：解析 HTML 建 DOM、CSS 建 CSSOM、布局、绘制、合成。</li></ol><p><strong>答题策略</strong>：前六步是网络，第七步是浏览器。把边界说清楚，比把渲染讲细更加分。</p>' },
      { h: 'DNS 这一段最容易讲错', html: '<p>很多人一张口就是「浏览器问根服务器」，这是错的。真实顺序是<strong>逐级缓存 + 递归查询</strong>：</p><ul><li>浏览器自己的 DNS 缓存（含「DNS 预取」的结果）；</li><li>操作系统缓存 / hosts 文件；</li><li>配置的递归解析器（运营商或公共 DNS）；</li><li>递归解析器再去问：根 → 顶级域（.com）→ 权威服务器，拿到 A/AAAA 记录。</li></ul><p>RFC 1034 把这两种模式区分得很清楚：<strong>递归</strong>是「你帮我问到底」，<strong>迭代</strong>是「你告诉我下一步问谁」。客户端一般请求递归，解析器之间用迭代。</p><p>工程含义：<strong>TLL 决定改动生效的速度</strong>。切换 IP 时如果 TTL 很长，旧 IP 还会被缓存很久——所以重大变更前要提前调小 TTL。这也是「DNS 已经改了但用户还是访问老服务器」的标准解释。</p>' },
      { h: '建连与请求：慢在哪', html: '<p>TCP 三次握手本身是 1 个 RTT，TLS 1.2 完整握手再加 2 个 RTT，TLS 1.3 只要 1 个。三个往返叠加，在跨洲链路上就是几百毫秒——用户感知的「打开慢」，很大一部分花在「还没开始传数据」上。</p><p>所以优化手段都对应这三段：</p><ul><li><strong>减少往返</strong>：连接复用（keep-alive / 连接池）、TLS 1.3、会话恢复、TCP Fast Open。</li><li><strong>提前建连</strong>：<code>preconnect</code>、<code>dns-prefetch</code>，在解析 HTML 时就把后面要用的连接建好。</li><li><strong>缩短物理距离</strong>：CDN 把内容放到离用户近的节点，DNS 按地域返回不同 IP。</li></ul><p>请求发出后还有一段常被忽略：<strong>服务端处理时间</strong>。客户端看到的 TTFB（首字节时间）包含了服务端排队 + 处理 + 回传，排查时要把「网络慢」和「后端慢」分开。</p>' },
      { h: '渲染：只讲边界，不背细节', html: '<p>收到 HTML 后浏览器的动作：解析 HTML 构建 DOM → 解析 CSS 构建 CSSOM → 合成渲染树 → 布局（Layout）→ 绘制（Paint）→ 合成（Composite）。JS 会阻塞 HTML 解析（除非 async/defer），所以脚本位置影响首屏。</p><p><strong>但这一段不属于网络范畴。</strong>面试时如果被追问「重排和重绘的区别」「合成层怎么来的」，那是浏览器原理题，不是这道题的主线。正确做法是：讲清「网络阶段结束于响应体到达」，然后把话题拉回「哪一段最慢、怎么定位」。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「哪一步最慢？」</strong>看场景：首屏通常是 DNS + 建连 + TTFB；重复访问则是缓存和后端。正确答法是「用 DevTools 的 Network/Performance 面板分段测，不猜」。</li><li><strong>「第二次访问为什么快？」</strong>DNS 缓存、连接复用、TLS 会话恢复、HTTP 缓存（强缓存直接不发请求，协商缓存发请求但只回 304）。</li><li><strong>「HTTPS 页面里请求 HTTP 资源会怎样？」</strong>混合内容，浏览器会拦截或警告；主动混合内容（脚本、样式）默认直接阻止。</li><li><strong>「CDN 是怎么生效的？」</strong>本质是 DNS 调度（CNAME 到 CDN 域名，按来源 IP 返回就近节点）+ 边缘节点缓存回源。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「浏览器直接问根域名服务器」——中间有递归解析器和各级缓存。</li><li>把 TLS 说成「先加密再建 TCP 连接」——TLS 跑在 TCP 之上，顺序是先 TCP 后 TLS。</li><li>把渲染细节当重点，讲了三分钟 DOM 树，却没提 DNS 和 TTFB。</li><li>忘了缓存：第二次访问可能一个网络请求都没有。</li><li>把「HTTP 缓存」和「DNS 缓存」混在一起谈，两者的失效机制完全不同。</li></ul>' }
    ],
    sourceHints: [
      { title: '前端与网络高频面试题（Front Talk）', url: 'https://front-talk.com/news/YMlhMmWvJd', note: '给出「DNS→TCP→TLS→HTTP→渲染」八步流程，是这道题的标准答案骨架' },
      { title: '金三银四软件开发面试必背：计算机网络高频 20 题', url: 'https://www.yeyulingfeng.com/a/525152.html', note: 'DNS/HTTP/TCP 分块覆盖，常见追问为「哪一步可以优化」' }
    ],
    refs: [
      { title: 'RFC 1034 · Domain Names — Concepts and Facilities', url: 'https://www.rfc-editor.org/rfc/rfc1034.html', supports: '递归与迭代两种解析模式的区分；TTL 缓存' },
      { title: 'RFC 1035 · Domain Names — Implementation and Specification', url: 'https://www.rfc-editor.org/rfc/rfc1035.html', supports: 'DNS 报文与资源记录格式' },
      { title: 'RFC 9293 · TCP（连接建立）', url: 'https://www.rfc-editor.org/rfc/rfc9293.html', supports: '三次握手建立连接' },
      { title: 'RFC 8446 · TLS 1.3（握手轮次）', url: 'https://www.rfc-editor.org/rfc/rfc8446.html', supports: '完整握手 1-RTT、会话恢复 0-RTT' }
    ]
  },
  {
    id: 'cookie-session-token',
    title: 'Cookie、Session、Token 到底怎么选？JWT 为什么难撤销？',
    category: '网络',
    date: '2026-12-02',
    time: '22:05',
    read: 8,
    hot: true,
    tags: ['Cookie', 'Session', 'JWT', '会话管理'],
    summary: '三者回答的是同一个问题：登录状态放哪。Cookie 是传输载体（浏览器自动携带），Session 把状态放服务端、客户端只存 ID，Token（JWT）把状态签名后放客户端。分布式下 Session 要共享，JWT 好扩展但撤销难。',
    sections: [
      { h: '30 秒速答', html: '<ul><li><strong>Cookie</strong>：浏览器存、每次同域请求自动带上的小段键值。它是<strong>载体</strong>，不是会话方案。</li><li><strong>Session</strong>：状态在<strong>服务端</strong>（内存/Redis），客户端只拿一个 SessionID。可随时让会话失效。</li><li><strong>Token（JWT）</strong>：状态<strong>签在客户端</strong>，服务端验签即可，不查存储。扩展性好，但撤销要靠短过期 + 黑名单/版本号。</li></ul><p><strong>选型口诀</strong>：<strong>要「随时踢人」选 Session，要「无状态横向扩展」选 Token。</strong>后台管理系统通常 Session 更省心，开放 API/跨域调用通常 Token 更方便。</p>' },
      { h: 'Cookie 的规范边界', html: '<p>RFC 6265 定义了 Cookie 的工作方式，几个常被问错的点：</p><ul><li><strong>大小不是「4KB 硬限制」</strong>。规范写的是实现应当<strong>至少</strong>支持每个 Cookie 4096 字节（按名字+值+属性的总长算）、每个域至少 50 个、总共至少 3000 个。这是「最低能力要求」，不是上限。</li><li><strong>Secure</strong>：只在 HTTPS 下发送。<strong>HttpOnly</strong>：JS 读不到，能降低 XSS 窃取会话的风险。</li><li><strong>Domain / Path</strong>：控制发送范围，配错会导致「登录了但另一个子域没登录」。</li><li><strong>SameSite</strong>：<strong>不在 RFC 6265 里</strong>，是 6265bis 草案引入的，用来限制跨站请求携带 Cookie（CSRF 的第一道防线）。面试时说「RFC 6265 定义了 SameSite」是错的。</li></ul><p>还有一个容易忽略的：Cookie 一旦设置，<strong>同域下每个请求都会带上</strong>，包括静态资源。所以别把用户信息塞进 Cookie，那是在给每个请求加头。</p>' },
      { h: 'Session 与 Token 的本质差别', html: '<p><strong>Session 是「服务端记着你是谁」</strong>：登录后生成一个随机 ID 存 Cookie，服务端用这个 ID 查会话数据。优点是能立刻失效（删掉记录即可）、能存任意状态；缺点是<strong>有状态</strong>——多台机器要共享（Redis/数据库）或做粘性会话，扩容和容灾都更麻烦。</p><p><strong>Token 是「你自己带着证明」</strong>：服务端签发一个签名过的凭证，之后每次请求带上，服务端验签就知道你是谁。优点是无状态、易水平扩展、天然适合跨域和第三方调用；缺点是<strong>签发出去就收不回</strong>。</p><p>为什么收不回？因为服务端不存任何记录，验证只看签名是否有效、是否过期。要让某个 Token 提前失效，只有三条路：</p><ul><li><strong>短过期 + Refresh Token</strong>：把风险窗口压到几分钟。</li><li><strong>黑名单</strong>：把要撤销的 jti 存 Redis，验签后再查一次——等于又引入了状态。</li><li><strong>版本号/密钥轮换</strong>：用户改密码就 bump 版本，旧 Token 全失效（粒度粗，但实现简单）。</li></ul>' },
      { h: '场景与取舍', html: '<p><strong>后台管理/单体应用</strong>：Session + Redis 最稳。要「强制下线」「查看在线设备」，Session 天然支持。</p><p><strong>开放 API / 移动端 / 跨域</strong>：Token 更合适。跨域带 Cookie 需要 <code>SameSite=None; Secure</code> 并且服务端配 CORS 凭据，链路更脆；用 Authorization 头反而干净。</p><p><strong>微服务内部调用</strong>：别用用户 Token 直传穿透所有服务，通常是在网关验完 Token 后换发内部凭证（或直接传可信的用户 ID + 签名），避免每层都验一遍。</p><p><strong>安全边界</strong>：Cookie 方案要防 CSRF（SameSite + CSRF Token）；Token 存在 localStorage 要防 XSS（脚本能读），存在 Cookie 又要防 CSRF。没有「绝对安全」的存储位置，只有配套的防御。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「JWT 是加密的吗？」</strong>默认不是。JWS 只签名，payload 是 base64url，谁都能解出来看。要保密得用 JWE，或干脆别把敏感信息放进去。</li><li><strong>「Token 存 localStorage 还是 Cookie？」</strong>localStorage 简单但可被 XSS 读取；Cookie 可设 HttpOnly 防 XSS，但要处理 CSRF。取舍取决于你更怕哪种攻击。</li><li><strong>「分布式 Session 怎么做？」</strong>集中存储（Redis）、粘性会话（按 IP/ID 固定后端）、会话复制。生产上最常见是 Redis + 合理的过期时间。</li><li><strong>「JWT 的 exp 到了会怎样？」</strong>服务端验签时检查过期，直接拒绝；客户端需要提前刷新，通常用 Refresh Token 换新的 Access Token。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「Cookie 有 4KB 硬限制」——规范是最低能力要求，不是上限。</li><li>说「RFC 6265 定义了 SameSite」——它在 6265bis 草案里。</li><li>说「JWT 更安全」——它只是无状态，安全取决于存储和传输。</li><li>把 Cookie 当本地存储用（塞大量数据），导致每个请求都背着几十 KB 的头。</li><li>认为 HttpOnly 能防 CSRF——它防的是 JS 读取，CSRF 是「借你的 Cookie 发请求」。</li></ul>' }
    ],
    sourceHints: [
      { title: '金三银四软件开发面试必背：计算机网络高频 20 题', url: 'https://www.yeyulingfeng.com/a/525152.html', note: 'Q5「Cookie 与 Session 的区别」为固定问法，追问常涉及分布式会话' },
      { title: '面试鸭 · HTTP 和 HTTPS 有什么区别？（同题集的会话管理追问）', url: 'https://www.mianshiya.com/favour/1832999715339554818/question/1780933295714889729', note: '确认会话/凭证属于 HTTP 部分的高频追问方向' }
    ],
    refs: [
      { title: 'RFC 6265 · HTTP State Management Mechanism', url: 'https://www.rfc-editor.org/rfc/rfc6265.html', supports: 'Cookie 属性（Secure/HttpOnly/Domain/Path）；实现至少支持 4096 字节/个、50 个/域、3000 个总量' },
      { title: 'RFC 7519 · JSON Web Token (JWT)', url: 'https://www.rfc-editor.org/rfc/rfc7519.html', supports: 'JWT 是「claims 的 URL 安全表示」，可被签名（JWS）或加密（JWE）' }
    ]
  },
  {
    id: 'cors-preflight',
    title: '跨域到底限制了什么？浏览器为什么要先发预检请求？',
    category: '网络',
    date: '2026-12-02',
    time: '22:00',
    read: 8,
    hot: true,
    tags: ['跨域', 'CORS', '同源策略', '预检'],
    summary: '同源策略限制的是「读响应」，不是「发请求」。当一个跨域请求「不够简单」（方法、头、Content-Type 超出白名单），浏览器会先发一个 OPTIONS 预检，问服务器允不允许，允许了才发真实请求。CORS 是浏览器行为，不是服务端鉴权。',
    sections: [
      { h: '30 秒速答', html: '<ul><li><strong>同源</strong> = 协议 + 域名 + 端口三者完全相同，任一不同即跨域。</li><li><strong>限制的是读</strong>：跨域请求其实发出去了（服务端可能已经处理了），但浏览器不让 JS 拿到响应。</li><li><strong>简单请求</strong>：方法限 GET/HEAD/POST，头都在白名单内，Content-Type 只能是三种之一。这种直接发，不预检。</li><li><strong>预检</strong>：不满足上面条件时，浏览器先发 <code>OPTIONS</code>，带 <code>Access-Control-Request-Method</code> 和 <code>-Headers</code>，服务器回 <code>Access-Control-Allow-*</code>，通过了才发真实请求。</li><li><strong>CORS 不防 CSRF</strong>：它管的是「你能不能读」，不是「请求能不能生效」。</li></ul>' },
      { h: '简单请求的判定标准（面试常考细节）', html: '<p>「简单请求」不是「看起来简单」，Fetch 标准给了明确条件，主要是三条：</p><ul><li><strong>方法</strong>：GET、HEAD、POST。</li><li><strong>请求头</strong>：只能出现 CORS 安全列表内的头，即 <code>Accept</code>、<code>Accept-Language</code>、<code>Content-Language</code>、<code>Content-Type</code>，且值长度<strong>不超过 128 字节</strong>。</li><li><strong>Content-Type</strong>：解析后的 essence 只能是 <code>application/x-www-form-urlencoded</code>、<code>multipart/form-data</code>、<code>text/plain</code> 三种。</li></ul><p>这条直接解释了一个经典现象：<strong>用 <code>application/json</code> 发 POST 一定触发预检</strong>，因为 json 不在那三种里。这也是「为什么很多老接口用 form 表单提交」的原因之一。</p><p>反过来，一个 <code>text/plain</code> 的 POST 是简单请求，<strong>不预检就直接发出去了</strong>——服务端如果按 Content-Type 判断「这是表单」而不校验来源，就可能被 CSRF 打穿。</p>' },
      { h: '预检请求到底在问什么', html: '<p>预检的本质是：<strong>「我接下来想用这个方法、带这些头访问你，你允许吗？」</strong>因为真实请求可能已经产生副作用（比如 DELETE），不能先斩后奏。</p><p>一次预检的报文：</p><pre><code>OPTIONS /api/orders HTTP/1.1\nOrigin: https://a.example.com\nAccess-Control-Request-Method: PUT\nAccess-Control-Request-Headers: content-type, x-token</code></pre><p>服务器要回：</p><pre><code>Access-Control-Allow-Origin: https://a.example.com\nAccess-Control-Allow-Methods: PUT, POST, GET\nAccess-Control-Allow-Headers: content-type, x-token\nAccess-Control-Max-Age: 600</code></pre><p>要点：</p><ul><li><code>Access-Control-Allow-Origin</code> 只能填<strong>一个</strong>具体源，或 <code>*</code>；想支持多个源必须按 <code>Origin</code> 回显并做白名单校验。</li><li><strong>带凭据（Cookie）时不能用 <code>*</code></strong>。Fetch 标准的校验逻辑是：只有当凭据模式不是 include 且值为 <code>*</code> 时才直接通过，否则必须与请求 Origin <strong>逐字节相等</strong>，且还要 <code>Access-Control-Allow-Credentials: true</code>。</li><li><code>Max-Age</code> 让结果进预检缓存，避免每个请求都 OPTIONS 一次。</li></ul>' },
      { h: '场景与取舍', html: '<p><strong>开发环境最常见的坑</strong>：本地 <code>localhost:3000</code> 调 <code>localhost:8080</code>，端口不同即跨域。方案是用开发服务器代理（同源转发），而不是让后端开 <code>*</code>。</p><p><strong>生产环境</strong>：在网关统一加 CORS 头，按环境配置白名单；不要在每个业务服务里各写一套。</p><p><strong>为什么「配置了 CORS 就安全」是错觉？</strong>因为 CORS 是浏览器遵守的约定，攻击者用 curl/脚本根本不看你这些头。CORS 的作用是「防止别的网站用用户浏览器读你的数据」，不是「防止别人调你的接口」。接口安全要靠鉴权、限流、CSRF Token。</p><p><strong>什么时候可以不用 CORS？</strong>同源部署（前端静态资源和 API 同域，用反向代理）；或服务间调用（没有浏览器，不存在同源策略）。</p>' },
      { h: '高频追问', html: '<ul><li><strong>「预检失败，请求发出去了吗？」</strong>真实请求<strong>没发</strong>。但简单请求是直接发的，失败只是「读不到响应」，副作用可能已经发生。</li><li><strong>「OPTIONS 返回 404/405 怎么办？」</strong>这是最常见的线上问题：后端路由没处理 OPTIONS，或网关拦了。要在框架/网关层显式放行。</li><li><strong>「CORS 能防 CSRF 吗？」</strong>不能。CSRF 要的是「请求生效」，而简单请求（如表单 POST）不需要预检就能生效。要用 SameSite Cookie + CSRF Token。</li><li><strong>「JSONP 和 CORS 什么关系？」</strong>JSONP 是 CORS 普及前用 <code>&lt;script&gt;</code> 绕过同源的老办法，只支持 GET、有安全风险，现在不该再用。</li></ul>' },
      { h: '易错点', html: '<ul><li>说「跨域请求被浏览器拦截了，没发出去」——简单请求发了，只是读不到响应。</li><li>以为 <code>Access-Control-Allow-Origin: *</code> 万能——带 Cookie 时无效。</li><li>把 CORS 当成服务端安全机制——它只约束浏览器。</li><li>忘了预检也走缓存：每个请求都 OPTIONS，白白多一个 RTT。</li><li>用 <code>application/json</code> 却以为不会预检。</li></ul>' }
    ],
    sourceHints: [
      { title: '金三银四软件开发面试必背：计算机网络高频 20 题', url: 'https://www.yeyulingfeng.com/a/525152.html', note: 'Q6「什么是跨域？如何解决」明确列出 CORS/Nginx/JSONP 三种方案' },
      { title: '前端与网络高频面试题（Front Talk）', url: 'https://front-talk.com/news/YMlhMmWvJd', note: '把同源策略与跨域列入浏览器/网络高频题，常见追问是预检请求' }
    ],
    refs: [
      { title: 'Fetch Standard（WHATWG）· CORS protocol', url: 'https://fetch.spec.whatwg.org/', supports: 'CORS 安全列表请求头的判定（含 128 字节与三种 Content-Type）；预检请求使用 OPTIONS 与 ACR-Method/Headers；CORS check 的逐字节比对与凭据规则' },
      { title: 'RFC 9110 · HTTP Semantics（Origin 与请求方法语义）', url: 'https://www.rfc-editor.org/rfc/rfc9110.html', supports: '方法语义与幂等性，解释为何非简单方法需要预检' }
    ]
  }
];




