package br.com.thiaguinho.central;
import java.util.*;
public final class LiveGate {
 private final Set<String> seen = new HashSet<>();
 private boolean ready=false;
 public void seed(Collection<String> keys){seen.addAll(keys);ready=true;}
 public boolean accept(String key,String uid,String self,String role,boolean active,String text){
  if(!ready||key==null||!seen.add(key))return false;
  return uid!=null&&!uid.equals(self)&&active&&"assistente".equals(role)&&text!=null&&!text.trim().isEmpty()&&!text.startsWith("[ARQUIVO")&&!text.startsWith("[IMAGEM");
 }
 public static String mention(String text){java.util.regex.Matcher m=java.util.regex.Pattern.compile("@(Muzi|thIAguinho)\\b").matcher(text);return m.find()?m.group(1):"";}
 public static boolean wake(String text){return java.util.regex.Pattern.compile("@thIAguinho\\b",java.util.regex.Pattern.CASE_INSENSITIVE).matcher(text).find()&&!java.util.regex.Pattern.compile("^\\s*\\[(AUTORIZAR|AUTORIZADO:|RECUSADO:|ARQUIVO|IMAGEM)",java.util.regex.Pattern.CASE_INSENSITIVE).matcher(text).find();}
}
