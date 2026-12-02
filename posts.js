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
  }
];




