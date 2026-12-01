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
  }
];
