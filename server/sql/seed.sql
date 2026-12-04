
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `merchant` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `merchant`;

LOCK TABLES `address` WRITE;
/*!40000 ALTER TABLE `address` DISABLE KEYS */;
INSERT INTO `address` VALUES (1,'张三','13845698525','北京市','北京市','朝阳区','三里屯SOHO 1号楼 102室',0,1),(2,'李四','15586545235','山东省','青岛市','崂山区','深圳路37号天泰金融广场',0,1),(3,'徐超','18888888887','上海市','上海市','天河区','105',1,1),(4,'王五','15569874545','山东省','青岛市','市南区','香港中路128号',1,2),(5,'赵六','136587456535','山东省','青岛市','市北区','登州路38号',0,2);
/*!40000 ALTER TABLE `address` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `adoption` WRITE;
/*!40000 ALTER TABLE `adoption` DISABLE KEYS */;
INSERT INTO `adoption` VALUES (1,'爱住宠物之家','海淀区',21,4.70,'http://localhost:3000/images/merchants/pic4.jpg'),(2,'汪汪宠物社','朝阳区',17,4.50,'http://localhost:3000/images/merchants/pic3.jpg'),(3,'宠物园','东城区',22,4.90,'http://localhost:3000/images/merchants/pic1.jpg'),(4,'萌宠乐园','朝阳区',15,4.60,'http://localhost:3000/images/merchants/pic2.jpg');
/*!40000 ALTER TABLE `adoption` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `cart` WRITE;
/*!40000 ALTER TABLE `cart` DISABLE KEYS */;
INSERT INTO `cart` VALUES (1,1,1,'皇家猫粮',199.00,1,'http://localhost:3000/images/products/1.jpg','2kg,鸡肉味','4,2'),(2,1,1,'皇家猫粮',398.00,2,'http://localhost:3000/images/products/1.jpg','5kg,三文鱼味','5,3'),(3,2,1,'冠能猫粮',318.00,1,'http://localhost:3000/images/products/2.jpg','5kg,牛肉味','11,7'),(4,1,2,'皇家猫粮',796.00,1,'http://localhost:3000/images/products/1.jpg','10kg,牛肉味','6,1');
/*!40000 ALTER TABLE `cart` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `category` WRITE;
/*!40000 ALTER TABLE `category` DISABLE KEYS */;
INSERT INTO `category` VALUES (1,'猫咪主粮'),(2,'猫咪零食'),(3,'猫咪玩具'),(4,'狗狗主粮'),(5,'狗狗零食'),(6,'狗狗玩具'),(7,'猫咪服饰'),(8,'狗狗服饰'),(9,'猫咪清洁'),(10,'狗狗清洁');
/*!40000 ALTER TABLE `category` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `merchant_service` WRITE;
/*!40000 ALTER TABLE `merchant_service` DISABLE KEYS */;
INSERT INTO `merchant_service` VALUES (1,1,'宠物洗澡',60.00,'次'),(2,1,'宠物美容',88.00,'次'),(3,1,'宠物接送',30.00,'次'),(4,1,'宠物寄养',50.00,'天'),(5,2,'疫苗接种',100.00,'次'),(6,2,'宠物洗澡',55.00,'次'),(7,2,'健康体检',150.00,'次'),(8,3,'宠物洗澡',50.00,'次'),(9,3,'宠物美容',80.00,'次'),(10,3,'宠物接送',25.00,'次'),(11,3,'宠物寄养',45.00,'天'),(12,4,'宠物美容',85.00,'次'),(13,4,'宠物接送',30.00,'次'),(14,4,'宠物寄养',55.00,'天'),(15,5,'宠物洗澡',65.00,'次'),(16,5,'宠物美容',90.00,'次'),(17,5,'宠物接送',30.00,'次'),(18,5,'宠物寄养',60.00,'天'),(19,5,'疫苗接种',110.00,'次'),(20,6,'宠物洗澡',58.00,'次'),(21,6,'宠物美容',80.00,'次'),(22,6,'宠物摄影',120.00,'次'),(23,7,'宠物洗澡',60.00,'次'),(24,7,'宠物美容',85.00,'次'),(25,7,'宠物接送',35.00,'次'),(26,7,'宠物寄养',55.00,'天'),(27,8,'宠物洗澡',70.00,'次'),(28,8,'宠物美容',110.00,'次'),(29,8,'宠物摄影',150.00,'次'),(30,9,'宠物洗澡',55.00,'次'),(31,9,'宠物美容',80.00,'次'),(32,9,'宠物接送',25.00,'次'),(33,9,'宠物寄养',48.00,'天'),(34,9,'疫苗接种',100.00,'次'),(35,10,'宠物洗澡',60.00,'次'),(36,10,'宠物美容',85.00,'次'),(37,10,'宠物接送',30.00,'次'),(38,10,'宠物寄养',55.00,'天'),(39,10,'疫苗接种',105.00,'次'),(40,11,'疫苗接种',98.00,'次'),(41,11,'宠物洗澡',55.00,'次'),(42,12,'宠物洗澡',60.00,'次'),(43,12,'宠物美容',85.00,'次'),(44,12,'宠物摄影',128.00,'次'),(45,13,'宠物摄影',120.00,'次'),(46,13,'宠物寄养',45.00,'天'),(47,14,'宠物洗澡',58.00,'次'),(48,14,'宠物美容',82.00,'次'),(49,14,'宠物摄影',130.00,'次'),(50,15,'宠物摄影',125.00,'次'),(51,15,'宠物寄养',50.00,'天'),(52,16,'宠物洗澡',60.00,'次'),(53,16,'宠物美容',85.00,'次'),(54,16,'宠物接送',30.00,'次'),(55,16,'宠物寄养',50.00,'天'),(56,16,'疫苗接种',100.00,'次'),(57,17,'疫苗接种',100.00,'次'),(58,17,'宠物洗澡',55.00,'次'),(59,18,'宠物洗澡',62.00,'次'),(60,18,'宠物美容',88.00,'次'),(61,18,'宠物接送',30.00,'次'),(62,18,'宠物寄养',52.00,'天'),(63,18,'疫苗接种',105.00,'次'),(64,19,'宠物洗澡',60.00,'次'),(65,19,'宠物美容',85.00,'次'),(66,19,'宠物接送',28.00,'次'),(67,19,'宠物寄养',50.00,'天'),(68,20,'宠物洗澡',65.00,'次'),(69,20,'宠物美容',90.00,'次'),(70,20,'宠物接送',30.00,'次'),(71,20,'宠物寄养',55.00,'天'),(72,21,'宠物摄影',118.00,'次'),(73,21,'宠物寄养',45.00,'天'),(74,22,'疫苗接种',100.00,'次'),(75,22,'宠物洗澡',58.00,'次'),(76,23,'疫苗接种',108.00,'次'),(77,23,'宠物洗澡',60.00,'次'),(78,24,'宠物摄影',120.00,'次'),(79,24,'宠物寄养',48.00,'天'),(80,25,'疫苗接种',99.00,'次'),(81,25,'宠物洗澡',55.00,'次');
/*!40000 ALTER TABLE `merchant_service` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `merchants` WRITE;
/*!40000 ALTER TABLE `merchants` DISABLE KEYS */;
INSERT INTO `merchants` VALUES (1,'宠爱一生宠物美容','北京市朝阳区',4.80,'13800138001','9:00-20:00','http://localhost:3000/images/merchants/pic1.jpg','洗澡,美容,接送,寄养','专业美容,环境幽雅,态度好'),(2,'萌宠医疗中心','北京市海淀区',3.20,'13800138002','24小时营业','http://localhost:3000/images/merchants/pic2.jpg','疫苗,洗澡,体检','专业医疗,服务到位,24小时接诊'),(3,'宠物之家寄养中心','北京市丰台区',2.80,'13800138003','8:00-22:00','http://localhost:3000/images/merchants/pic3.jpg','洗澡,美容,接送,寄养','性价比高,环境幽雅,安心寄养'),(4,'汪汪乐园宠物训练','北京市西城区',4.70,'13800138004','10:00-19:00','http://localhost:3000/images/merchants/pic4.jpg','美容,接送,寄养','专业训练,环境幽雅,服务到位'),(5,'喵星人生活馆','北京市东城区',4.60,'13800138005','10:00-21:00','http://localhost:3000/images/merchants/pic5.jpg','洗澡,美容,接送,寄养,疫苗','性价比高,环境幽雅,猫咪友好'),(6,'宠物乐园用品店','北京市昌平区',4.30,'13800138006','9:30-20:30','http://localhost:3000/images/merchants/pic1.jpg','洗澡,美容,摄影','专业美容,环境幽雅,态度好'),(7,'汪福来宠物医院','北京市通州区',4.90,'13800138007','24小时营业','http://localhost:3000/images/merchants/pic2.jpg','洗澡,美容,接送,寄养','专业医疗,环境幽雅,口碑好'),(8,'宠物天堂美容SPA','北京市大兴区',4.70,'13800138008','10:00-20:00','http://localhost:3000/images/merchants/pic3.jpg','洗澡,美容,摄影','高端SPA,环境幽雅,态度好'),(9,'萌宠乐园','北京市顺义区',3.90,'13800138009','9:00-21:00','http://localhost:3000/images/merchants/pic4.jpg','洗澡,美容,接送,寄养,疫苗','服务全面,性价比高,接送方便'),(10,'宠物训练学院','北京市房山区',4.60,'13800138010','10:00-18:00','http://localhost:3000/images/merchants/pic5.jpg','洗澡,美容,接送,寄养,疫苗','专业训练,耐心负责,效果好'),(11,'爱宠医疗','北京市石景山区',3.70,'13800138011','8:30-21:30','http://localhost:3000/images/merchants/pic1.jpg','疫苗,洗澡','专业医疗,价格透明,态度好'),(12,'宠乐汇','北京市门头沟区',4.30,'13800138012','10:00-20:00','http://localhost:3000/images/merchants/pic2.jpg','洗澡,美容,摄影','专业摄影,环境幽雅,出片率高'),(13,'宠物星球','北京市密云区',3.40,'13800138013','9:00-21:00','http://localhost:3000/images/merchants/pic3.jpg','摄影,寄养','安心寄养,环境干净,性价比高'),(14,'宠悦阁','北京市延庆区',4.40,'13800138014','10:00-20:30','http://localhost:3000/images/merchants/pic4.jpg','洗澡,美容,摄影','专业美容,服务到位,环境幽雅'),(15,'卖萌宠物生活馆','北京市怀柔区',4.60,'13800138015','9:30-20:00','http://localhost:3000/images/merchants/pic5.jpg','摄影,寄养','专业摄影,安心寄养,态度好'),(16,'宠爱有家','北京市平谷区',4.20,'13800138016','10:00-20:00','http://localhost:3000/images/merchants/pic1.jpg','洗澡,美容,接送,寄养,疫苗','一站式服务,环境幽雅,口碑好'),(17,'萌宠之家','北京市顺义区',4.50,'13800138017','9:00-21:00','http://localhost:3000/images/merchants/pic2.jpg','疫苗,洗澡','疫苗齐全,服务到位,性价比高'),(18,'宠你一生','北京市大兴区',4.30,'13800138018','10:00-20:30','http://localhost:3000/images/merchants/pic3.jpg','洗澡,美容,接送,寄养,疫苗','服务全面,态度好,接送方便'),(19,'宠物世界','北京市昌平区',4.40,'13800138019','9:30-20:00','http://localhost:3000/images/merchants/pic4.jpg','洗澡,美容,接送,寄养','专业美容,安心寄养,环境干净'),(20,'爱宠天地','北京市通州区',4.60,'13800138020','10:00-21:00','http://localhost:3000/images/merchants/pic5.jpg','洗澡,美容,接送,寄养','环境幽雅,服务到位,口碑好'),(21,'宠乐坊','北京市房山区',4.20,'13800138021','9:00-20:00','http://localhost:3000/images/merchants/pic1.jpg','摄影,寄养','专业摄影,安心寄养,性价比高'),(22,'萌宠天地','北京市石景山区',4.50,'13800138022','10:00-20:30','http://localhost:3000/images/merchants/pic2.jpg','疫苗,洗澡','疫苗齐全,洗护专业,态度好'),(23,'宠爱一生','北京市海淀区',4.80,'13800138023','9:30-21:00','http://localhost:3000/images/merchants/pic3.jpg','疫苗,洗澡','专业医疗,环境幽雅,24小时接诊'),(24,'宠萌汇','北京市朝阳区',4.40,'13800138024','10:00-20:00','http://localhost:3000/images/merchants/pic4.jpg','摄影,寄养','专业摄影,安心寄养,环境干净'),(25,'萌宠乐园','北京市东城区',4.30,'13800138025','9:00-21:00','http://localhost:3000/images/merchants/pic5.jpg','疫苗,洗澡','洗护专业,性价比高,态度好');
/*!40000 ALTER TABLE `merchants` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES (1,1,1,'皇家猫粮','http://localhost:3000/images/products/1.jpg','5kg,三文鱼味','5,3',398.00,1,398.00),(2,1,2,'冠能猫粮','http://localhost:3000/images/products/2.jpg','5kg,牛肉味','11,7',318.00,1,318.00),(3,2,1,'皇家猫粮','http://localhost:3000/images/products/1.jpg','2kg,鸡肉味','4,2',199.00,2,398.00),(4,3,3,'渴望猫粮','http://localhost:3000/images/products/3.jpg','','',550.00,1,550.00);
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES (1,'ORD202612030001',1,716.00,'PAID','mock','MOCK_TXN_202612030001','张三','13845698525','北京市北京市朝阳区三里屯SOHO 1号楼 102室','2026-12-03 10:15:00','2026-12-03 10:02:30',NULL,'2026-12-03 10:00:00'),(2,'ORD202612030002',1,398.00,'PENDING',NULL,NULL,'李四','15586545235','山东省青岛市崂山区深圳路37号天泰金融广场','2026-12-03 21:47:04',NULL,NULL,'2026-12-03 21:32:04'),(3,'ORD202612030003',1,550.00,'CANCELLED',NULL,NULL,'张三','13845698525','北京市北京市朝阳区三里屯SOHO 1号楼 102室','2026-12-03 11:15:00',NULL,'2026-12-03 11:05:00','2026-12-03 11:00:00');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,'皇家猫粮',199.00,2000,1,'http://localhost:3000/images/products/1.jpg','皇家猫粮幼猫猫粮K36奶糕BK34离乳期专用全价主食粮',259.00),(2,'冠能猫粮',159.00,1500,1,'http://localhost:3000/images/products/2.jpg','冠能猫粮三文鱼成猫粮，呵护肠胃，适合室内猫',199.00),(3,'渴望猫粮',550.00,2600,1,'http://localhost:3000/images/products/3.jpg','Orijen渴望鸡肉猫粮，原装进口，全价成猫幼猫猫粮',599.00),(4,'爱肯拿猫粮',328.00,4000,1,'http://localhost:3000/images/products/4.jpg','爱肯拿猫粮，无谷鸡肉农场盛宴鱼肉进口成幼猫粮',408.00),(5,'纽翠斯猫粮',194.00,5000,1,'http://localhost:3000/images/products/5.jpg','纽翠斯猫粮，鸡肉进口无谷高蛋白成猫冻干双拼幼猫粮',300.00),(6,'江小傲猫粮',88.00,6000,1,'http://localhost:3000/images/products/5-1.jpg','江小傲无谷全价全期鲜肉猫粮，成猫幼猫主食',110.00),(7,'蓝氏猫粮',329.00,3000,1,'http://localhost:3000/images/products/5-2.jpg','蓝氏猫粮，成幼猫适用，全价主食',440.00),(8,'麦富迪猫粮',149.00,4500,1,'http://localhost:3000/images/products/5-3.jpg','麦富迪猫粮，成猫通用营养猫粮，三文鱼鱼油猫粮10kg',319.00),(9,'力狼猫粮',175.00,4000,1,'http://localhost:3000/images/products/5-4.jpg','力狼猫粮10kg，成猫幼猫粮，高蛋白猫食营养粮',206.00),(10,'鲜朗猫粮',126.00,5000,1,'http://localhost:3000/images/products/5-5.jpg','鲜朗猫粮2kg，低温烘焙全价鸡肉天然无谷成猫幼猫粮',200.00),(11,'凯锐思冻干',15.00,2800,2,'http://localhost:3000/images/products/6.jpg','凯锐思冻干，鸡肉冻干猫零食，猫咪肉类营养零食',19.00),(12,'K9系列冻干',28.00,3300,2,'http://localhost:3000/images/products/7.jpg','猫咪冻干鸡肉粒，营养猫零食，适合成猫和幼猫',33.00),(13,'优质冻干',15.90,2500,2,'http://localhost:3000/images/products/8.jpg','冻干猫咪零食，宠物零食磨牙补钙营养猫粮拌饭',19.00),(14,'多春鱼冻干',15.70,3000,2,'http://localhost:3000/images/products/9.jpg','小鱼干多春鱼冻干，猫咪营养零食',18.80),(15,'多特斯毛象',27.90,3500,2,'http://localhost:3000/images/products/11.jpg','凯锐思鱼油猫条，鱼肉条猫咪零食，营养补充',29.90),(16,'虾仁冻干',16.90,4000,2,'http://localhost:3000/images/products/12.jpg','虾仁冻干猫零食，鲜大虾蛋白虾干，猫咪狗狗肉干',39.90),(17,'纯鸡肉冻干',23.90,3200,2,'http://localhost:3000/images/products/13.jpg','冻干鸡肉粒猫零食，营养增肥发腮，500g宠物全家桶',32.90),(18,'旋转风车',19.90,1500,3,'http://localhost:3000/images/products/21.jpg','猫咪风车玩具，自嗨解闷，宠物转盘逗猫，磨牙耐咬',28.40),(19,'遥控逗猫车',22.10,2700,3,'http://localhost:3000/images/products/22.jpg','智能遥控逗猫车，电动逗猫，宠物猫咪用品',31.90),(20,'猫玩具逗猫',3.90,3900,3,'http://localhost:3000/images/products/23.jpg','猫玩具逗猫，缓解猫咪无聊，逗猫解闷耐咬玩具',10.90),(21,'小黄鸭漏食',12.79,1200,3,'http://localhost:3000/images/products/24.jpg','宠物玩具，自嗨解闷逗猫，漏食零食盒，不倒翁小黄鸭',18.90),(22,'电动小老鼠',27.20,2800,3,'http://localhost:3000/images/products/25.jpg','猫咪玩具，自嗨解闷仿真发声，电动逗猫小老鼠',32.00),(23,'土狗狗粮',16.80,3526,4,'http://localhost:3000/images/products/6-1.jpg','土狗狗粮10斤装，幼犬成犬中华田园犬通用全价犬粮',19.80),(24,'牛肉粒幼犬',69.00,2145,5,'http://localhost:3000/images/products/6-2.jpg','狗狗训练奖励零食，牛肉粒幼犬小型犬，泰迪训练冻干宠物零食',89.00),(25,'狗狗玩具磨',9.80,1255,6,'http://localhost:3000/images/products/6-3.jpg','狗狗玩具，磨牙耐咬洁齿磨牙棒，适合小中大型犬',11.90),(26,'蛋糕防掉毛',25.40,699,7,'http://localhost:3000/images/products/7-1.jpg','春夏宠物蛋糕比熊小狗衣服，轻薄透气防掉毛',29.90),(27,'狗狗衣服薄',10.00,5466,8,'http://localhost:3000/images/products/7-2.jpg','狗狗衣服，薄款夏季背心，适合小型犬',11.80),(28,'宠物泪痕湿巾',8.20,1588,9,'http://localhost:3000/images/products/8-1.jpg','宠物泪痕湿巾，猫咪去眼屎擦眼睛，狗狗湿巾清洁眼部',12.10),(29,'宠物湿巾',10.90,3278,10,'http://localhost:3000/images/products/8-2.jpg','宠物用品宠物湿巾，狗狗专用清洁擦拭，去泪痕清洁湿巾',13.90);
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `products_images` WRITE;
/*!40000 ALTER TABLE `products_images` DISABLE KEYS */;
INSERT INTO `products_images` VALUES (1,1,'http://localhost:3000/images/products/d-1.jpg'),(2,1,'http://localhost:3000/images/products/d-2.jpg'),(3,1,'http://localhost:3000/images/products/d-3.jpg'),(4,2,'http://localhost:3000/images/products/d-4.jpg'),(5,2,'http://localhost:3000/images/products/d-5.jpg'),(6,2,'http://localhost:3000/images/products/d-6.jpg');
/*!40000 ALTER TABLE `products_images` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `spec_attribute` WRITE;
/*!40000 ALTER TABLE `spec_attribute` DISABLE KEYS */;
INSERT INTO `spec_attribute` VALUES (1,'重量'),(2,'口味');
/*!40000 ALTER TABLE `spec_attribute` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `spec_value` WRITE;
/*!40000 ALTER TABLE `spec_value` DISABLE KEYS */;
INSERT INTO `spec_value` VALUES (1,2,'牛肉味',1.00,1),(2,2,'鸡肉味',1.00,1),(3,2,'三文鱼味',1.00,1),(4,1,'2kg',1.00,1),(5,1,'5kg',2.00,1),(6,1,'10kg',4.00,1),(7,2,'牛肉味',1.00,2),(8,2,'鸡肉味',1.00,2),(9,2,'三文鱼味',1.00,2),(10,1,'2kg',1.00,2),(11,1,'5kg',2.00,2);
/*!40000 ALTER TABLE `spec_value` ENABLE KEYS */;
UNLOCK TABLES;

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'mock_openid_001','爱猫的小明','http://localhost:3000/images/default-avatar.png','690edffcbb22ec44481af16e6c4b02b6:13d1f1c9a318a772706f486f53f33097','4ceb9e48c3b7cee2e70abe18b614b87ed4c0749f879a49edb09e8c89d01dd598'),(2,'mock_openid_002','铲屎官小红','http://localhost:3000/images/default-avatar.png','858e86f85446290dc6af4217bcac3693:18d8a7118bc5a93fea918f4efec9894b','602deb9307e4501d17f9664f209ef39e5642f429bfccae9e71c6857cda3fc4e7');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

